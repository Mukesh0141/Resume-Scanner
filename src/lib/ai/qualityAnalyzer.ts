import type { ParsedResume, QualityIssue, QualityReport } from "@/types";

const WEAK_VERBS = [
  "worked", "helped", "assisted", "handled", "responsible for", "did", "made",
  "participated", "involved in", "tried", "used", "tasked with", "learned",
];

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "have", "were",
  "been", "will", "into", "using", "based", "over", "more", "than", "also",
  "such", "their", "about", "which", "when", "where", "what", "each", "other",
  "through", "during", "within", "across", "among",
]);

const COMMON_MISSPELLINGS: Record<string, string> = {
  recieve: "receive",
  seperate: "separate",
  occured: "occurred",
  managment: "management",
  developement: "development",
  enviroment: "environment",
  experiance: "experience",
  responsibilites: "responsibilities",
  tecnical: "technical",
  langauge: "language",
  databse: "database",
  algoritm: "algorithm",
  performace: "performance",
  collabration: "collaboration",
  succesful: "successful",
};

export function analyzeResumeQuality(
  rawText: string,
  parsed: ParsedResume,
  extractionWarnings: string[] = []
): QualityReport {
  const issues: QualityIssue[] = [];
  const lower = rawText.toLowerCase();

  // 1. Weak action verbs
  const weakVerbsFound: string[] = [];
  for (const verb of WEAK_VERBS) {
    const regex = new RegExp(`\\b${verb.replace(/\s+/g, "\\s+")}\\b`, "i");
    if (regex.test(rawText)) {
      weakVerbsFound.push(verb);
    }
  }
  if (weakVerbsFound.length > 0) {
    issues.push({
      id: "q_weak_verbs",
      category: "weak_verbs",
      severity: weakVerbsFound.length >= 3 ? "high" : "medium",
      title: "Weak or passive phrasing detected",
      detail: `Found ${weakVerbsFound.length} passive phrases (${weakVerbsFound.slice(0, 5).join(", ")}). Replace them with strong ownership verbs like Architected, Automated, Built, Optimized, or Delivered.`,
    });
  }

  // 2. Collect all bullets & check quantifiable metrics
  const allBullets = [
    ...parsed.experience.flatMap((e) => e.bullets),
    ...parsed.internships.flatMap((i) => i.bullets),
    ...parsed.projects.flatMap((p) => p.bullets),
  ];

  const quantifiedBullets = allBullets.filter((b) =>
    /\d+%|\$\d+|\b\d+\s*(ms|s|sec|users|requests|hrs|hours|days|x|times|k|m|gb|mb|records|clients|students)\b/i.test(b)
  );

  if (allBullets.length > 0 && quantifiedBullets.length / allBullets.length < 0.3) {
    issues.push({
      id: "q_metrics",
      category: "missing_metrics",
      severity: "high",
      title: "Low density of measurable achievements",
      detail: `Only ${quantifiedBullets.length} of ${allBullets.length} bullet points contain concrete numbers or impact metrics. Add verifiable scope, scale, latency, or volume where accurate.`,
    });
  }

  // 3. Spelling / typos
  const foundTypos: string[] = [];
  for (const [wrong, right] of Object.entries(COMMON_MISSPELLINGS)) {
    if (new RegExp(`\\b${wrong}\\b`, "i").test(rawText)) {
      foundTypos.push(`"${wrong}" → "${right}"`);
    }
  }
  if (foundTypos.length > 0) {
    issues.push({
      id: "q_spelling",
      category: "grammar",
      severity: "high",
      title: "Spelling errors detected",
      detail: `Fix spelling mistakes: ${foundTypos.join(", ")}.`,
    });
  }

  // 4. First-person pronouns & irrelevant info
  if (/\b(i|my|me|myself)\b/i.test(rawText)) {
    issues.push({
      id: "q_pronouns",
      category: "sentence_structure",
      severity: "low",
      title: "First-person pronouns found",
      detail: "Resumes should use implied first-person (action-verb-first bullets) rather than 'I', 'my', or 'me'.",
    });
  }

  if (/\b(marital status|father'?s name|date of birth|hobbies|gender|religion|nationality)\b/i.test(lower)) {
    issues.push({
      id: "q_irrelevant",
      category: "irrelevant",
      severity: "medium",
      title: "Unnecessary personal details detected",
      detail: "Remove personal details like marital status, date of birth, or hobbies unless explicitly requested by the employer.",
    });
  }

  // 5. Repeated words
  const wordCounts = new Map<string, number>();
  const tokens = lower.match(/\b[a-z]{4,}\b/g) || [];
  for (const t of tokens) {
    if (!STOP_WORDS.has(t)) {
      wordCounts.set(t, (wordCounts.get(t) || 0) + 1);
    }
  }
  const repeatedWords = Array.from(wordCounts.entries())
    .filter(([, count]) => count >= 6)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word, count]) => ({ word, count }));

  if (repeatedWords.length > 0) {
    issues.push({
      id: "q_repetition",
      category: "repetition",
      severity: "low",
      title: "Repeated vocabulary",
      detail: `Words repeated frequently: ${repeatedWords.map((r) => `${r.word} (${r.count}x)`).join(", ")}. Vary your phrasing for stronger readability.`,
    });
  }

  // 6. Resume length & section organization
  if (parsed.wordCount < 180) {
    issues.push({
      id: "q_length_short",
      category: "length",
      severity: "high",
      title: "Resume is too brief",
      detail: `Only ${parsed.wordCount} words detected. Aim for 350–650 words on a 1-page resume with detailed project and experience bullets.`,
    });
  } else if (parsed.wordCount > 1100) {
    issues.push({
      id: "q_length_long",
      category: "length",
      severity: "medium",
      title: "Resume may be too dense",
      detail: `${parsed.wordCount} words (~${parsed.estimatedPages} pages). Trim older or low-impact bullets to keep recruiter scan time under 10 seconds.`,
    });
  }

  if (!parsed.email || !parsed.phone) {
    issues.push({
      id: "q_contact",
      category: "organization",
      severity: "high",
      title: "Incomplete contact information",
      detail: "Ensure both a professional email address and phone number are clearly visible in the header.",
    });
  }

  if (parsed.skills.length < 4) {
    issues.push({
      id: "q_skills_missing",
      category: "organization",
      severity: "high",
      title: "Skills section is sparse or missing",
      detail: "Add a dedicated Technical Skills section grouped by Languages, Frameworks, Databases, and Tools.",
    });
  }

  // 7. ATS-unfriendly formatting warnings
  const atsFormattingWarnings = [...extractionWarnings];
  if (/[│┃┆║╔╗╚╝═]/.test(rawText) || /\t{2,}/.test(rawText)) {
    atsFormattingWarnings.push("Detected multi-column tab stops or table box characters that can scramble ATS reading order.");
  }
  if (!parsed.sectionsFound.includes("experience") && !parsed.sectionsFound.includes("internships") && parsed.projects.length === 0) {
    atsFormattingWarnings.push("Standard section headings (Experience, Projects, Education, Skills) were not clearly recognized.");
  }
  if (atsFormattingWarnings.length > 0) {
    issues.push({
      id: "q_ats_format",
      category: "ats_formatting",
      severity: "medium",
      title: "Potential ATS parsing risks",
      detail: atsFormattingWarnings.join(" "),
    });
  }

  // Average sentence/bullet length
  const sentences = rawText.split(/[.!?\n]+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 3);
  const avgSentenceLength =
    sentences.length > 0
      ? Math.round(
          sentences.reduce((sum, s) => sum + s.split(/\s+/).length, 0) / sentences.length
        )
      : 12;

  if (avgSentenceLength > 26) {
    issues.push({
      id: "q_sentence_len",
      category: "sentence_structure",
      severity: "medium",
      title: "Long sentences or bullets",
      detail: `Average line length is ${avgSentenceLength} words. Keep bullet points concise (12–22 words) for quick skimming.`,
    });
  }

  const readabilityGrade =
    avgSentenceLength <= 18 && foundTypos.length === 0
      ? "Clear & Concise"
      : avgSentenceLength <= 24
        ? "Moderate"
        : "Dense / Needs Editing";

  return {
    issues,
    weakVerbsFound,
    repeatedWords,
    quantifiedBulletsCount: quantifiedBullets.length,
    totalBulletsCount: allBullets.length,
    avgSentenceLength,
    atsFormattingWarnings,
    readabilityGrade,
  };
}
