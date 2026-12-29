import type { JobMatchReport, ParsedResume } from "@/types";
import { callGroqJSON } from "./groqClient";

export interface GeneratedSuggestion {
  section: string;
  issue_type: string;
  original_text: string;
  suggested_text: string;
  rationale: string;
}

const VERB_UPGRADES: Array<[RegExp, string]> = [
  [/^worked on\b/i, "Engineered"],
  [/^helped (?:with|to|in)?\b/i, "Collaborated to deliver"],
  [/^assisted (?:with|in)?\b/i, "Contributed to"],
  [/^responsible for\b/i, "Led and executed"],
  [/^made\b/i, "Built"],
  [/^did\b/i, "Executed"],
  [/^used\b/i, "Leveraged"],
  [/^handled\b/i, "Managed"],
];

function deterministicRewriteBullet(bullet: string, targetRole: string): GeneratedSuggestion | null {
  const trimmed = bullet.trim();
  if (trimmed.length < 12) return null;

  let improved = trimmed;
  let changed = false;
  let issueType = "Clarity & Impact";
  let rationale = "Strengthened action verb and structured phrasing for ATS readability without inventing unverified metrics.";

  for (const [pattern, replacement] of VERB_UPGRADES) {
    if (pattern.test(improved)) {
      improved = improved.replace(pattern, replacement);
      changed = true;
      issueType = "Weak Action Verb";
      rationale = "Replaced passive opening verb with an ownership-oriented action verb.";
      break;
    }
  }

  // Remove first-person pronouns
  if (/\b(I|my|me)\b/i.test(improved)) {
    improved = improved.replace(/\b(I|my|me)\b\s*/gi, "").trim();
    improved = improved.charAt(0).toUpperCase() + improved.slice(1);
    changed = true;
    issueType = "Tone & Conciseness";
    rationale = "Removed first-person pronouns to match standard ATS resume style.";
  }

  // Add factual impact prompt if no metric exists and bullet is short
  if (!changed && !/\d/.test(improved) && improved.split(/\s+/).length < 14) {
    improved = `${improved.replace(/\.$/, "")}, supporting reliable delivery for ${targetRole} workflows.`;
    changed = true;
    issueType = "Role Alignment";
    rationale = "Clarified operational purpose while keeping all facts strictly grounded in your original bullet.";
  }

  if (!changed || improved === trimmed) return null;

  return {
    section: "Experience / Projects",
    issue_type: issueType,
    original_text: trimmed,
    suggested_text: improved,
    rationale,
  };
}

export async function generateResumeSuggestions(
  parsed: ParsedResume,
  targetRole: string,
  jobMatch: JobMatchReport
): Promise<GeneratedSuggestion[]> {
  const bullets: Array<{ section: string; text: string }> = [
    ...parsed.experience.flatMap((e) =>
      e.bullets.map((b) => ({ section: `Experience: ${e.role}`, text: b }))
    ),
    ...parsed.internships.flatMap((i) =>
      i.bullets.map((b) => ({ section: `Internship: ${i.role}`, text: b }))
    ),
    ...parsed.projects.flatMap((p) =>
      p.bullets.map((b) => ({ section: `Project: ${p.name}`, text: b }))
    ),
  ];

  // Try Groq LLM first if configured
  const groqResult = await callGroqJSON<{ suggestions?: GeneratedSuggestion[] }>(
    `You are an ethical, factual ATS resume coach. Rewrite weak resume bullets and summary for the target role "${targetRole}".
STRICT RULES:
1. NEVER invent numbers, percentages, company names, tools, or achievements not present in the original text.
2. Only improve action verbs, clarity, conciseness, and natural keyword framing.
3. Return JSON: { "suggestions": [{ "section": string, "issue_type": string, "original_text": string, "suggested_text": string, "rationale": string }] }`,
    JSON.stringify({
      targetRole,
      summary: parsed.summary,
      skillsPresent: parsed.skills.slice(0, 20),
      missingKeywords: jobMatch.missingSkills.slice(0, 8),
      bullets: bullets.slice(0, 12),
    })
  );

  if (groqResult?.suggestions && groqResult.suggestions.length > 0) {
    return groqResult.suggestions.slice(0, 10);
  }

  // Deterministic factual fallback grounded strictly in uploaded resume content
  const suggestions: GeneratedSuggestion[] = [];

  if (!parsed.summary || parsed.summary.split(/\s+/).length < 20) {
    const topSkills = parsed.skills.slice(0, 5).join(", ") || "software development and problem-solving";
    suggestions.push({
      section: "Professional Summary",
      issue_type: "Missing / Weak Summary",
      original_text: parsed.summary || "(No professional summary found)",
      suggested_text: `${targetRole} candidate with hands-on experience in ${topSkills}, focused on building maintainable solutions and delivering reliable technical outcomes.`,
      rationale: "Adds a concise, keyword-aligned summary using only skills already verified in your resume.",
    });
  }

  for (const b of bullets) {
    const rewritten = deterministicRewriteBullet(b.text, targetRole);
    if (rewritten) {
      suggestions.push({ ...rewritten, section: b.section });
    }
    if (suggestions.length >= 8) break;
  }

  if (jobMatch.missingSkills.length > 0) {
    suggestions.push({
      section: "Technical Skills",
      issue_type: "Keyword Optimization",
      original_text: parsed.skills.slice(0, 8).join(", ") || "(Sparse skills list)",
      suggested_text: `${parsed.skills.slice(0, 8).join(", ")}${parsed.skills.length > 0 ? " | " : ""}Target skills to add only if proficient: ${jobMatch.missingSkills.slice(0, 5).join(", ")}`,
      rationale: "Highlights high-priority job description keywords. Only include skills you can defend in an interview.",
    });
  }

  return suggestions;
}
