import { NextResponse } from "next/server";
import { checkRateLimit, createId, getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { extractTextFromResumeBuffer, validateResumeFile } from "@/lib/ai/fileExtractor";
import { parseResumeText } from "@/lib/ai/resumeParser";
import { analyzeResumeQuality } from "@/lib/ai/qualityAnalyzer";
import { analyzeJobMatch, extractKeywordsFromJobDescription } from "@/lib/ai/jobMatcher";
import { calculateATSScore } from "@/lib/ai/atsAnalyzer";
import { generateResumeSuggestions } from "@/lib/ai/improvementEngine";
import { calculateCareerReadiness } from "@/lib/ai/gapAnalyzer";
import type { BuilderResume, ParsedResume } from "@/types";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const url = new URL(req.url);
  const scanId = url.searchParams.get("scanId");

  const scans = db
    .prepare(
      `SELECT rs.*, a.overall_score, a.keywords_score, a.experience_score, a.formatting_score,
              a.relevance_score, a.education_score, a.grammar_score, a.strengths, a.weaknesses,
              a.missing_keywords, a.critical_issues, a.recommendations, a.disclaimer,
              r.title as resume_title, r.file_name, r.parsed_json, r.builder_json
       FROM resume_scans rs
       JOIN ats_scores a ON a.scan_id = rs.id
       JOIN resumes r ON r.id = rs.resume_id
       WHERE rs.user_id = ?
       ORDER BY rs.created_at DESC
       LIMIT 20`
    )
    .all(user.id) as Array<Record<string, unknown>>;

  const formatted = scans.map((s) => {
    const suggestions = db
      .prepare("SELECT * FROM resume_suggestions WHERE scan_id = ? ORDER BY created_at ASC")
      .all(s.id as string);
    const skillGaps = db
      .prepare("SELECT * FROM skill_gaps WHERE scan_id = ?")
      .all(s.id as string);

    return {
      id: s.id,
      resume_id: s.resume_id,
      resume_title: s.resume_title,
      file_name: s.file_name,
      target_role: s.target_role,
      career_readiness_score: s.career_readiness_score,
      readiness_breakdown: JSON.parse(s.readiness_breakdown as string),
      quality_report: JSON.parse(s.quality_report as string),
      job_match_report: JSON.parse(s.job_match_report as string),
      parsed_resume: JSON.parse(s.parsed_json as string),
      builder_resume: s.builder_json ? JSON.parse(s.builder_json as string) : null,
      ats_score: {
        overall_score: s.overall_score,
        keywords_score: s.keywords_score,
        experience_score: s.experience_score,
        formatting_score: s.formatting_score,
        relevance_score: s.relevance_score,
        education_score: s.education_score,
        grammar_score: s.grammar_score,
        strengths: JSON.parse(s.strengths as string),
        weaknesses: JSON.parse(s.weaknesses as string),
        missing_keywords: JSON.parse(s.missing_keywords as string),
        critical_issues: JSON.parse(s.critical_issues as string),
        recommendations: JSON.parse(s.recommendations as string),
        disclaimer: s.disclaimer,
      },
      suggestions,
      skill_gaps: skillGaps,
      created_at: s.created_at,
    };
  });

  if (scanId) {
    const found = formatted.find((x) => x.id === scanId) || null;
    return NextResponse.json({ scan: found, scans: formatted });
  }

  return NextResponse.json({ scan: formatted[0] || null, scans: formatted });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!checkRateLimit(`scan:${user.id}`, 12, 60_000)) {
    return NextResponse.json({ error: "Scan rate limit reached. Please wait a minute." }, { status: 429 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const existingResumeId = (formData.get("resumeId") as string | null) || "";
    const targetRole = ((formData.get("targetRole") as string | null) || "").trim();
    const jobDescription = ((formData.get("jobDescription") as string | null) || "").trim();
    const jobUrl = ((formData.get("jobUrl") as string | null) || "").trim();

    if (!targetRole) {
      return NextResponse.json({ error: "Please enter a target job role." }, { status: 400 });
    }

    const db = getDb();
    const now = new Date().toISOString();

    let resumeId = existingResumeId;
    let rawText = "";
    let parsedResume: ParsedResume;
    let extractionWarnings: string[] = [];

    if (file && file.size > 0) {
      const validation = validateResumeFile(file.name, file.size);
      if (!validation.valid || !validation.ext) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const extracted = await extractTextFromResumeBuffer(buffer, validation.ext);
      rawText = extracted.text;
      extractionWarnings = extracted.warnings;

      if (!rawText || rawText.length < 30) {
        return NextResponse.json(
          {
            error:
              "Could not extract readable text from this file. Please upload a text-based PDF or DOCX resume.",
          },
          { status: 400 }
        );
      }

      parsedResume = await parseResumeText(rawText);
      resumeId = createId("res");
      const builderDefault: BuilderResume = {
        ...parsedResume,
        template: "modern",
        accentColor: "#2563EB",
        fontFamily: "sans",
        fontSize: "md",
        lineSpacing: "normal",
        sectionOrder: [
          "summary",
          "skills",
          "experience",
          "internships",
          "projects",
          "education",
          "certifications",
          "achievements",
        ],
      };

      db.prepare(
        `INSERT INTO resumes (id, user_id, title, file_name, file_type, file_size, raw_text, parsed_json, builder_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        resumeId,
        user.id,
        file.name.replace(/\.(pdf|docx|doc)$/i, ""),
        file.name,
        validation.ext,
        file.size,
        rawText,
        JSON.stringify(parsedResume),
        JSON.stringify(builderDefault),
        now,
        now
      );
    } else if (existingResumeId) {
      const row = db
        .prepare("SELECT * FROM resumes WHERE id = ? AND user_id = ?")
        .get(existingResumeId, user.id) as Record<string, unknown> | undefined;
      if (!row) {
        return NextResponse.json({ error: "Selected resume not found." }, { status: 404 });
      }
      rawText = row.raw_text as string;
      parsedResume = JSON.parse(row.parsed_json as string) as ParsedResume;
    } else {
      return NextResponse.json({ error: "Please upload a PDF, DOCX, or DOC resume." }, { status: 400 });
    }

    // Store job description record
    const jdKeywords = extractKeywordsFromJobDescription(jobDescription, targetRole);
    const jdId = createId("jd");
    db.prepare(
      `INSERT INTO job_descriptions (id, user_id, target_role, company, source_url, raw_text, extracted_keywords, created_at)
       VALUES (?, ?, ?, '', ?, ?, ?, ?)`
    ).run(jdId, user.id, targetRole, jobUrl, jobDescription, JSON.stringify(jdKeywords), now);

    // Run deterministic + AI analysis pipeline
    const qualityReport = analyzeResumeQuality(rawText, parsedResume, extractionWarnings);
    const jobMatchReport = analyzeJobMatch(rawText, parsedResume, targetRole, jobDescription);
    const atsScore = calculateATSScore(parsedResume, qualityReport, jobMatchReport);
    const suggestions = await generateResumeSuggestions(parsedResume, targetRole, jobMatchReport);

    // Get latest interview average if any
    const interviewAvgRow = db
      .prepare("SELECT AVG(overall_score) as avg_score FROM interview_sessions WHERE user_id = ? AND overall_score > 0")
      .get(user.id) as { avg_score: number | null } | undefined;

    const readiness = calculateCareerReadiness(
      parsedResume,
      atsScore,
      jobMatchReport,
      interviewAvgRow?.avg_score ? Math.round(interviewAvgRow.avg_score) : 0
    );

    const scanId = createId("scan");
    db.prepare(
      `INSERT INTO resume_scans (id, user_id, resume_id, job_description_id, target_role, career_readiness_score, readiness_breakdown, quality_report, job_match_report, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      scanId,
      user.id,
      resumeId,
      jdId,
      targetRole,
      readiness.overallScore,
      JSON.stringify(readiness),
      JSON.stringify(qualityReport),
      JSON.stringify(jobMatchReport),
      now
    );

    db.prepare(
      `INSERT INTO ats_scores (id, scan_id, overall_score, keywords_score, experience_score, formatting_score, relevance_score, education_score, grammar_score, strengths, weaknesses, missing_keywords, critical_issues, recommendations, disclaimer)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      createId("ats"),
      scanId,
      atsScore.overall_score,
      atsScore.keywords_score,
      atsScore.experience_score,
      atsScore.formatting_score,
      atsScore.relevance_score,
      atsScore.education_score,
      atsScore.grammar_score,
      JSON.stringify(atsScore.strengths),
      JSON.stringify(atsScore.weaknesses),
      JSON.stringify(atsScore.missing_keywords),
      JSON.stringify(atsScore.critical_issues),
      JSON.stringify(atsScore.recommendations),
      atsScore.disclaimer
    );

    const insertGap = db.prepare(
      "INSERT INTO skill_gaps (id, scan_id, skill_name, category, priority, status, recommended_resource) VALUES (?, ?, ?, ?, ?, 'missing', ?)"
    );
    for (const s of jobMatchReport.skillsToLearn) {
      insertGap.run(createId("gap"), scanId, s.skill, "Technical", s.priority, s.reason);
    }

    const insertSug = db.prepare(
      `INSERT INTO resume_suggestions (id, scan_id, resume_id, section, issue_type, original_text, suggested_text, rationale, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`
    );
    const savedSuggestions = suggestions.map((s) => {
      const id = createId("sug");
      insertSug.run(
        id,
        scanId,
        resumeId,
        s.section,
        s.issue_type,
        s.original_text,
        s.suggested_text,
        s.rationale,
        now
      );
      return { id, scan_id: scanId, resume_id: resumeId, ...s, status: "pending", created_at: now };
    });

    // Update user profile target_role if empty
    db.prepare(
      "UPDATE user_profiles SET target_role = CASE WHEN target_role = '' THEN ? ELSE target_role END, updated_at = ? WHERE user_id = ?"
    ).run(targetRole, now, user.id);

    return NextResponse.json({
      scan: {
        id: scanId,
        resume_id: resumeId,
        file_name: file?.name || "Uploaded Resume",
        target_role: targetRole,
        career_readiness_score: readiness.overallScore,
        readiness_breakdown: readiness,
        quality_report: qualityReport,
        job_match_report: jobMatchReport,
        parsed_resume: parsedResume,
        ats_score: atsScore,
        suggestions: savedSuggestions,
        created_at: now,
      },
    });
  } catch (err) {
    console.error("Scan error:", err);
    return NextResponse.json({ error: "Resume analysis failed. Please try again." }, { status: 500 });
  }
}
