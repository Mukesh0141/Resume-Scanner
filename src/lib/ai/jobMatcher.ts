import type { JobMatchReport, ParsedResume } from "@/types";

interface RoleBenchmark {
  keywords: string[];
  coreSkills: string[];
  recommendedProjects: Array<{
    title: string;
    description: string;
    skillsCovered: string[];
  }>;
}

const ROLE_BENCHMARKS: Array<{ match: RegExp; benchmark: RoleBenchmark }> = [
  {
    match: /(full[\s-]?stack|frontend|backend|software|web|react|next|node)/i,
    benchmark: {
      keywords: [
        "TypeScript", "JavaScript", "React", "Next.js", "Node.js", "REST API",
        "PostgreSQL", "SQL", "Git", "Docker", "CI/CD", "Unit Testing", "Tailwind CSS",
        "System Design", "Authentication", "Performance Optimization",
      ],
      coreSkills: ["TypeScript", "React", "Node.js", "SQL", "Git", "REST API", "Docker"],
      recommendedProjects: [
        {
          title: "Multi-Tenant SaaS Analytics Dashboard",
          description: "Build a role-based dashboard with REST APIs, PostgreSQL indexing, caching, and automated integration tests.",
          skillsCovered: ["TypeScript", "Next.js", "PostgreSQL", "Docker", "CI/CD"],
        },
        {
          title: "Real-Time Collaborative Task Engine",
          description: "Implement optimistic UI updates, WebSocket event sync, and rate-limited backend endpoints.",
          skillsCovered: ["React", "Node.js", "Redis", "Unit Testing"],
        },
      ],
    },
  },
  {
    match: /(data\s*analyst|business\s*analyst|bi|power\s*bi|tableau|analytics)/i,
    benchmark: {
      keywords: [
        "SQL", "Python", "Excel", "Power BI", "Tableau", "Data Cleaning",
        "ETL", "KPI", "A/B Testing", "Statistics", "Data Visualization", "PostgreSQL",
        "Pandas", "Dashboarding", "Stakeholder Reporting",
      ],
      coreSkills: ["SQL", "Python", "Power BI", "Excel", "Pandas", "Statistics"],
      recommendedProjects: [
        {
          title: "End-to-End Revenue & Cohort Retention Dashboard",
          description: "Clean raw transactional CSVs with Python/Pandas, model star-schema tables in SQL, and publish interactive Power BI KPIs.",
          skillsCovered: ["SQL", "Python", "Pandas", "Power BI"],
        },
        {
          title: "A/B Test Conversion & Funnel Analysis",
          description: "Design hypothesis tests, compute statistical significance, and present executive recommendations.",
          skillsCovered: ["Statistics", "Excel", "Tableau", "SQL"],
        },
      ],
    },
  },
  {
    match: /(ai|ml|machine\s*learning|data\s*scientist|nlp|llm)/i,
    benchmark: {
      keywords: [
        "Python", "Machine Learning", "PyTorch", "TensorFlow", "Scikit-learn",
        "Pandas", "NumPy", "SQL", "NLP", "LLM", "RAG", "FastAPI", "Docker",
        "Feature Engineering", "Model Evaluation", "Git",
      ],
      coreSkills: ["Python", "Scikit-learn", "PyTorch", "SQL", "Pandas", "FastAPI"],
      recommendedProjects: [
        {
          title: "Production RAG Document Assistant",
          description: "Build a chunking + embedding retrieval pipeline with FastAPI, vector search, and evaluation benchmarks.",
          skillsCovered: ["Python", "LLM", "FastAPI", "Docker"],
        },
        {
          title: "Customer Churn Prediction Pipeline",
          description: "Train gradient-boosted models with cross-validation, SHAP explainability, and REST inference.",
          skillsCovered: ["Scikit-learn", "Pandas", "Feature Engineering", "SQL"],
        },
      ],
    },
  },
  {
    match: /(devops|cloud|sre|platform|aws|azure)/i,
    benchmark: {
      keywords: [
        "AWS", "Docker", "Kubernetes", "Terraform", "CI/CD", "Linux",
        "GitHub Actions", "Python", "Bash", "Monitoring", "Prometheus", "Grafana",
        "Networking", "IAM", "Security",
      ],
      coreSkills: ["Docker", "Kubernetes", "AWS", "Terraform", "CI/CD", "Linux"],
      recommendedProjects: [
        {
          title: "Zero-Downtime Kubernetes Deployment Pipeline",
          description: "Provision cloud infra with Terraform, containerize microservices, and automate canary rollouts with observability.",
          skillsCovered: ["Terraform", "Docker", "Kubernetes", "CI/CD"],
        },
      ],
    },
  },
];

const DEFAULT_BENCHMARK: RoleBenchmark = ROLE_BENCHMARKS[0].benchmark;

const SKILL_DICTIONARY = [
  "Python", "JavaScript", "TypeScript", "Java", "C++", "C#", "Go", "SQL", "NoSQL",
  "React", "Next.js", "Angular", "Vue", "Node.js", "Express", "FastAPI", "Django", "Flask",
  "PostgreSQL", "MySQL", "MongoDB", "Redis", "Supabase", "Firebase", "AWS", "Azure", "GCP",
  "Docker", "Kubernetes", "Terraform", "Git", "GitHub", "CI/CD", "Linux", "REST API",
  "GraphQL", "Machine Learning", "Deep Learning", "PyTorch", "TensorFlow", "Scikit-learn",
  "Pandas", "NumPy", "Power BI", "Tableau", "Excel", "NLP", "LLM", "RAG", "Tailwind CSS",
  "Unit Testing", "Pytest", "Jest", "Agile", "Scrum", "System Design", "Data Structures",
  "Algorithms", "ETL", "Statistics", "A/B Testing", "Microservices", "HTML", "CSS",
];

export function extractKeywordsFromJobDescription(jdText: string, targetRole: string): string[] {
  const benchmark =
    ROLE_BENCHMARKS.find((r) => r.match.test(targetRole))?.benchmark || DEFAULT_BENCHMARK;

  if (!jdText || jdText.trim().length < 20) {
    return benchmark.keywords;
  }

  const found = new Set<string>();
  for (const skill of SKILL_DICTIONARY) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b${escaped}\\b`, "i").test(jdText)) {
      found.add(skill);
    }
  }

  // Also extract capitalized multi-word or technical terms from JD
  for (const kw of benchmark.keywords) {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b${escaped}\\b`, "i").test(jdText)) {
      found.add(kw);
    }
  }

  if (found.size < 6) {
    benchmark.keywords.slice(0, 12).forEach((k) => found.add(k));
  }

  return Array.from(found);
}

export function analyzeJobMatch(
  rawResumeText: string,
  parsed: ParsedResume,
  targetRole: string,
  jobDescriptionText: string
): JobMatchReport {
  const benchmark =
    ROLE_BENCHMARKS.find((r) => r.match.test(targetRole))?.benchmark || DEFAULT_BENCHMARK;

  const importantKeywords = extractKeywordsFromJobDescription(jobDescriptionText, targetRole);
  const resumeLower = rawResumeText.toLowerCase();
  const parsedSkillsLower = parsed.skills.map((s) => s.toLowerCase());

  const matchingSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const kw of importantKeywords) {
    const kwLower = kw.toLowerCase();
    const escaped = kwLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const inText = new RegExp(`\\b${escaped}\\b`, "i").test(resumeLower);
    const inSkills = parsedSkillsLower.some((s) => s.includes(kwLower) || kwLower.includes(s));

    if (inText || inSkills) {
      matchingSkills.push(kw);
    } else {
      missingSkills.push(kw);
    }
  }

  const keywordRatio =
    importantKeywords.length > 0 ? matchingSkills.length / importantKeywords.length : 0.5;
  const hasRelevantExperience =
    parsed.experience.length > 0 || parsed.internships.length > 0 || parsed.projects.length >= 2;

  const compatibilityPercentage = Math.min(
    96,
    Math.max(
      18,
      Math.round(keywordRatio * 72 + (hasRelevantExperience ? 16 : 6) + (parsed.education.length > 0 ? 8 : 0))
    )
  );

  const relevantExperience: string[] = [];
  for (const exp of [...parsed.experience, ...parsed.internships]) {
    relevantExperience.push(`${exp.role}${exp.company ? ` at ${exp.company}` : ""}`);
  }
  for (const proj of parsed.projects.slice(0, 3)) {
    relevantExperience.push(`Project: ${proj.name}`);
  }

  const missingQualifications: string[] = [];
  if (parsed.experience.length === 0 && parsed.internships.length === 0) {
    missingQualifications.push("Direct industry or internship experience listed under Experience/Internships.");
  }
  if (
    /bachelor|degree|b\.?tech|computer science/i.test(jobDescriptionText) &&
    parsed.education.length === 0
  ) {
    missingQualifications.push("Formal degree/education credentials clearly formatted in an Education section.");
  }
  if (missingSkills.length > 4) {
    missingQualifications.push(`Core role skills missing from resume: ${missingSkills.slice(0, 5).join(", ")}.`);
  }

  const skillsToLearn = missingSkills.slice(0, 8).map((skill, idx) => ({
    skill,
    priority: (idx < 3 ? "high" : idx < 6 ? "medium" : "low") as "high" | "medium" | "low",
    reason: `Explicitly expected for ${targetRole} roles${jobDescriptionText ? " and referenced in the job description" : ""}.`,
  }));

  const profileComparison: JobMatchReport["profileComparison"] = [
    {
      dimension: "Technical Skills Coverage",
      candidateStatus: `${matchingSkills.length}/${importantKeywords.length} target keywords matched`,
      idealRequirement: `80%+ coverage of core ${targetRole} stack`,
      matchLevel: keywordRatio >= 0.7 ? "strong" : keywordRatio >= 0.4 ? "partial" : "gap",
    },
    {
      dimension: "Practical Experience & Projects",
      candidateStatus: `${parsed.experience.length} roles, ${parsed.internships.length} internships, ${parsed.projects.length} projects`,
      idealRequirement: "Relevant production experience or 2–3 deployed projects",
      matchLevel:
        parsed.experience.length > 0 || parsed.projects.length >= 2
          ? "strong"
          : parsed.projects.length === 1
            ? "partial"
            : "gap",
    },
    {
      dimension: "Education & Credentials",
      candidateStatus:
        parsed.education.length > 0
          ? parsed.education[0].degree
          : "No education section parsed",
      idealRequirement: "Relevant degree or verified certifications",
      matchLevel: parsed.education.length > 0 ? "strong" : "gap",
    },
    {
      dimension: "ATS Structure & Clarity",
      candidateStatus: `${parsed.sectionsFound.length} standard sections, ${parsed.wordCount} words`,
      idealRequirement: "Clean single-column structure with quantified bullets",
      matchLevel: parsed.sectionsFound.length >= 4 ? "strong" : "partial",
    },
  ];

  return {
    compatibilityPercentage,
    matchingSkills,
    missingSkills,
    relevantExperience,
    missingQualifications,
    importantKeywords,
    recommendedProjects: benchmark.recommendedProjects,
    skillsToLearn,
    profileComparison,
  };
}
