import type {
  EducationItem,
  ExperienceItem,
  ParsedResume,
  ProjectItem,
} from "@/types";
import { callGroqJSON } from "./groqClient";

const SECTION_PATTERNS: Array<{ key: string; regex: RegExp }> = [
  { key: "summary", regex: /^(professional\s+summary|summary|profile|objective|about\s+me|career\s+objective)$/i },
  { key: "skills", regex: /^(technical\s+skills|skills|core\s+competencies|technologies|tech\s+stack|expertise)$/i },
  { key: "experience", regex: /^(work\s+experience|experience|professional\s+experience|employment\s+history|career\s+history)$/i },
  { key: "internships", regex: /^(internships?|internship\s+experience)$/i },
  { key: "projects", regex: /^(projects?|key\s+projects|academic\s+projects|personal\s+projects)$/i },
  { key: "education", regex: /^(education|academic\s+background|qualifications)$/i },
  { key: "certifications", regex: /^(certifications?|licenses?\s*(&|and)?\s*certifications?|courses)$/i },
  { key: "achievements", regex: /^(achievements?|awards?|honors?|accomplishments?)$/i },
];

const KNOWN_TECH_SKILLS = [
  "Python", "JavaScript", "TypeScript", "Java", "C++", "C#", "Go", "Rust", "SQL", "NoSQL",
  "React", "Next.js", "Angular", "Vue", "Node.js", "Express", "FastAPI", "Django", "Flask",
  "Spring Boot", "HTML", "CSS", "Tailwind CSS", "Bootstrap", "PostgreSQL", "MySQL", "MongoDB",
  "Redis", "SQLite", "Supabase", "Firebase", "AWS", "Azure", "GCP", "Docker", "Kubernetes",
  "Git", "GitHub", "CI/CD", "Linux", "REST API", "GraphQL", "Microservices", "Machine Learning",
  "Deep Learning", "TensorFlow", "PyTorch", "Scikit-learn", "Pandas", "NumPy", "Power BI",
  "Tableau", "Excel", "Data Analysis", "NLP", "LLM", "Generative AI", "LangChain", "Figma",
  "Agile", "Scrum", "Jira", "Unit Testing", "Jest", "Pytest", "Playwright",
];

function uid(prefix: string, idx: number): string {
  return `${prefix}_${idx + 1}`;
}

function cleanLine(line: string): string {
  return line.replace(/^[\u2022\u2023\u25E6\u2043\u2219•\-*]+\s*/, "").trim();
}

function splitSections(rawText: string): Record<string, string[]> {
  const lines = rawText.split("\n").map((l) => l.trim());
  const sections: Record<string, string[]> = { header: [] };
  let current = "header";

  for (const line of lines) {
    if (!line) continue;
    const normalized = line.replace(/[:\-_]+$/, "").trim();
    const matched = SECTION_PATTERNS.find((p) => p.regex.test(normalized));
    if (matched) {
      current = matched.key;
      if (!sections[current]) sections[current] = [];
      continue;
    }
    if (!sections[current]) sections[current] = [];
    sections[current].push(line);
  }
  return sections;
}

function parseExperienceBlock(lines: string[], prefix: string): ExperienceItem[] {
  if (!lines || lines.length === 0) return [];
  const items: ExperienceItem[] = [];
  let current: ExperienceItem | null = null;

  for (const line of lines) {
    const isBullet = /^[\u2022\u2023\u25E6\u2043\u2219•\-*]/.test(line);
    const hasDateRange = /\b(20\d{2}|19\d{2}|present|current)\b/i.test(line);

    if (!isBullet && (hasDateRange || line.includes("|") || line.includes(" - ") || line.includes("–"))) {
      if (current) items.push(current);
      const parts = line.split(/\s*[|–]\s*|\s+-\s+/);
      current = {
        id: uid(prefix, items.length),
        role: (parts[0] || line).trim(),
        company: (parts[1] || "").trim(),
        duration: (parts[2] || (hasDateRange ? line.match(/(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{4}).*$/i)?.[0] || "" : "")).trim(),
        bullets: [],
      };
    } else if (current) {
      const cleaned = cleanLine(line);
      if (cleaned) current.bullets.push(cleaned);
    } else {
      current = {
        id: uid(prefix, items.length),
        role: cleanLine(line),
        company: "",
        duration: "",
        bullets: [],
      };
    }
  }
  if (current) items.push(current);
  return items;
}

function parseProjectsBlock(lines: string[]): ProjectItem[] {
  if (!lines || lines.length === 0) return [];
  const projects: ProjectItem[] = [];
  let current: ProjectItem | null = null;

  for (const line of lines) {
    const isBullet = /^[\u2022\u2023\u25E6\u2043\u2219•\-*]/.test(line);
    if (!isBullet && line.length < 95) {
      if (current) projects.push(current);
      const [namePart, techPart] = line.split(/\s*[|:]\s*/);
      const techStack = techPart
        ? techPart.split(/[,/]/).map((s) => s.trim()).filter(Boolean)
        : KNOWN_TECH_SKILLS.filter((skill) =>
            new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(line)
          );
      current = {
        id: uid("proj", projects.length),
        name: (namePart || line).trim(),
        techStack,
        bullets: [],
      };
    } else if (current) {
      const cleaned = cleanLine(line);
      if (cleaned) {
        current.bullets.push(cleaned);
        for (const skill of KNOWN_TECH_SKILLS) {
          if (
            !current.techStack.includes(skill) &&
            new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(cleaned)
          ) {
            current.techStack.push(skill);
          }
        }
      }
    } else {
      current = {
        id: uid("proj", projects.length),
        name: cleanLine(line),
        techStack: [],
        bullets: [],
      };
    }
  }
  if (current) projects.push(current);
  return projects;
}

function parseEducationBlock(lines: string[]): EducationItem[] {
  if (!lines || lines.length === 0) return [];
  const items: EducationItem[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = cleanLine(lines[i]);
    if (!line) continue;
    const yearMatch = line.match(/\b(19|20)\d{2}(?:\s*[-–]\s*(?:(19|20)\d{2}|present))?\b/i);
    const gpaMatch = line.match(/(?:gpa|cgpa|percentage)[:\s]*([\d.]+(?:\s*\/\s*[\d.]+|%)?)/i);
    if (
      /\b(b\.?tech|b\.?e\.?|b\.?sc|m\.?tech|m\.?sc|mba|bachelor|master|ph\.?d|diploma|high school|university|college|institute)\b/i.test(
        line
      ) ||
      items.length === 0
    ) {
      const parts = line.split(/\s*[|–-]\s*/);
      items.push({
        id: uid("edu", items.length),
        degree: (parts[0] || line).trim(),
        institution: (parts[1] || "").trim(),
        year: yearMatch?.[0] || "",
        gpa: gpaMatch?.[1] || undefined,
      });
    } else if (items.length > 0) {
      const last = items[items.length - 1];
      if (!last.institution) last.institution = line;
      if (!last.year && yearMatch) last.year = yearMatch[0];
      if (!last.gpa && gpaMatch) last.gpa = gpaMatch[1];
    }
  }
  return items;
}

export async function parseResumeText(rawText: string): Promise<ParsedResume> {
  const sections = splitSections(rawText);
  const headerText = (sections.header || []).join("\n");

  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = rawText.match(/(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/);
  const linkedinMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const githubMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);

  const firstHeaderLine = (sections.header || []).find(
    (l) => !l.includes("@") && !/\d{5,}/.test(l) && l.length >= 3 && l.length <= 50
  );

  // Extract skills from skills section + full text match
  const skillTokens = new Set<string>();
  if (sections.skills) {
    const joined = sections.skills.join(", ");
    joined
      .split(/[,|•;\n]/)
      .map((s) => s.replace(/^[^a-zA-Z0-9]+/, "").trim())
      .filter((s) => s.length >= 2 && s.length <= 35 && !s.includes(":"))
      .forEach((s) => skillTokens.add(s));
  }
  for (const skill of KNOWN_TECH_SKILLS) {
    if (new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(rawText)) {
      skillTokens.add(skill);
    }
  }

  const wordCount = rawText.split(/\s+/).filter(Boolean).length;
  const parsed: ParsedResume = {
    name: firstHeaderLine || "Candidate Name",
    email: emailMatch?.[0] || "",
    phone: phoneMatch?.[0] || "",
    location:
      headerText.match(/\b([A-Z][a-z]+(?:\s[A-Z][a-z]+)*,\s*(?:[A-Z]{2}|India|USA|UK|Canada))\b/)?.[0] || "",
    linkedin: linkedinMatch?.[0] || "",
    github: githubMatch?.[0] || "",
    portfolio: "",
    summary: (sections.summary || []).map(cleanLine).join(" "),
    skills: Array.from(skillTokens).slice(0, 45),
    experience: parseExperienceBlock(sections.experience || [], "exp"),
    internships: parseExperienceBlock(sections.internships || [], "intern"),
    projects: parseProjectsBlock(sections.projects || []),
    education: parseEducationBlock(sections.education || []),
    certifications: (sections.certifications || []).map(cleanLine).filter(Boolean),
    achievements: (sections.achievements || []).map(cleanLine).filter(Boolean),
    sectionsFound: Object.keys(sections).filter((k) => k !== "header" && sections[k].length > 0),
    wordCount,
    estimatedPages: Math.max(1, Math.ceil(wordCount / 475)),
  };

  // Optional Groq enrichment if API key is configured
  const enriched = await callGroqJSON<Partial<ParsedResume>>(
    "You are an accurate ATS resume parser. Extract only facts present in the resume text. Return JSON with keys: name, email, phone, location, summary, skills (string[]), certifications (string[]), achievements (string[]). Never invent data.",
    `Resume text:\n${rawText.slice(0, 8000)}`
  );

  if (enriched) {
    if (enriched.name && enriched.name !== "Candidate Name") parsed.name = enriched.name;
    if (enriched.summary && !parsed.summary) parsed.summary = enriched.summary;
    if (Array.isArray(enriched.skills) && enriched.skills.length > parsed.skills.length) {
      parsed.skills = Array.from(new Set([...parsed.skills, ...enriched.skills])).slice(0, 50);
    }
    if (Array.isArray(enriched.certifications) && enriched.certifications.length > 0 && parsed.certifications.length === 0) {
      parsed.certifications = enriched.certifications;
    }
    if (Array.isArray(enriched.achievements) && enriched.achievements.length > 0 && parsed.achievements.length === 0) {
      parsed.achievements = enriched.achievements;
    }
  }

  return parsed;
}
