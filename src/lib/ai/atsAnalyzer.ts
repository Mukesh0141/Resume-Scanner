import type {
  ATSScoreBreakdown,
  JobMatchReport,
  ParsedResume,
  QualityReport,
} from "@/types";

export function calculateATSScore(
  parsed: ParsedResume,
  quality: QualityReport,
  jobMatch: JobMatchReport
): ATSScoreBreakdown {
  // 1. Keywords and skills: 25 points
  const totalKw = Math.max(1, jobMatch.importantKeywords.length);
  const kwRatio = jobMatch.matchingSkills.length / totalKw;
  const keywords_score = Math.min(
    25,
    Math.round(kwRatio * 20 + Math.min(5, parsed.skills.length * 0.4))
  );

  // 2. Work experience and achievements: 20 points
  const expCount = parsed.experience.length + parsed.internships.length;
  const projCount = parsed.projects.length;
  const quantRatio =
    quality.totalBulletsCount > 0
      ? quality.quantifiedBulletsCount / quality.totalBulletsCount
      : 0;
  const experience_score = Math.min(
    20,
    Math.round(
      Math.min(8, expCount * 4 + projCount * 2) +
        Math.min(6, quality.totalBulletsCount * 0.6) +
        quantRatio * 6
    )
  );

  // 3. Resume formatting: 20 points
  let formatting_score = 20;
  if (!parsed.email) formatting_score -= 3;
  if (!parsed.phone) formatting_score -= 2;
  if (parsed.sectionsFound.length < 4) formatting_score -= 4;
  if (parsed.wordCount < 180 || parsed.wordCount > 1100) formatting_score -= 3;
  formatting_score -= Math.min(6, quality.atsFormattingWarnings.length * 3);
  formatting_score = Math.max(4, formatting_score);

  // 4. Job relevance: 20 points
  const relevance_score = Math.min(
    20,
    Math.round((jobMatch.compatibilityPercentage / 100) * 20)
  );

  // 5. Education and certifications: 10 points
  const education_score = Math.min(
    10,
    (parsed.education.length > 0 ? 7 : 2) + Math.min(3, parsed.certifications.length * 1.5)
  );

  // 6. Grammar and readability: 5 points
  const highGrammarIssues = quality.issues.filter(
    (i) => i.category === "grammar" || i.category === "weak_verbs"
  ).length;
  const grammar_score = Math.max(1, 5 - highGrammarIssues);

  const overall_score = Math.min(
    100,
    keywords_score +
      experience_score +
      formatting_score +
      relevance_score +
      Math.round(education_score) +
      grammar_score
  );

  const strengths: string[] = [];
  if (keywords_score >= 18) strengths.push(`Strong keyword alignment (${jobMatch.matchingSkills.length} target skills matched).`);
  if (formatting_score >= 16) strengths.push("Clean, ATS-parseable section structure and contact header.");
  if (quality.quantifiedBulletsCount >= 2) strengths.push(`Includes ${quality.quantifiedBulletsCount} quantified impact statements.`);
  if (parsed.projects.length >= 2) strengths.push(`Demonstrates hands-on execution across ${parsed.projects.length} projects.`);
  if (strengths.length === 0) strengths.push("Core contact details and foundational sections are present.");

  const weaknesses: string[] = [];
  if (keywords_score < 16) weaknesses.push("Missing high-priority technical keywords expected for the target role.");
  if (quality.quantifiedBulletsCount < 2) weaknesses.push("Too few bullet points include measurable scope, volume, or performance impact.");
  if (quality.weakVerbsFound.length > 0) weaknesses.push(`Passive phrasing detected (${quality.weakVerbsFound.slice(0, 3).join(", ")}).`);
  if (!parsed.summary) weaknesses.push("Missing a targeted Professional Summary tailored to the role.");

  const critical_issues = quality.issues
    .filter((i) => i.severity === "high")
    .map((i) => `${i.title}: ${i.detail}`);

  const recommendations: string[] = [
    ...(jobMatch.missingSkills.length > 0
      ? [`Incorporate missing role keywords naturally where you have real experience: ${jobMatch.missingSkills.slice(0, 6).join(", ")}.`]
      : []),
    ...(quality.weakVerbsFound.length > 0
      ? ["Rewrite passive bullets using strong action verbs (Architected, Engineered, Automated, Optimized)."]
      : []),
    "Use the Resume Improvement Studio to accept targeted bullet rewrites without fabricating metrics.",
    "Follow the generated Career Roadmap to close remaining skill and project gaps.",
  ];

  return {
    overall_score,
    keywords_score,
    experience_score,
    formatting_score,
    relevance_score,
    education_score: Math.round(education_score),
    grammar_score,
    strengths,
    weaknesses,
    missing_keywords: jobMatch.missingSkills,
    critical_issues,
    recommendations,
    disclaimer:
      "Note: This is an estimated ATS compatibility score derived from deterministic parsing checks, keyword alignment, and resume quality heuristics. It is not the proprietary score of any specific employer's ATS software.",
  };
}
