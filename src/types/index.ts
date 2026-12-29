export interface User {
  id: string;
  email: string;
  name: string;
  auth_provider: string;
  created_at: string;
}

export interface UserProfile {
  user_id: string;
  target_role: string;
  experience_level: "student" | "fresher" | "mid" | "senior";
  location: string;
  linkedin_url: string;
  github_url: string;
  portfolio_url: string;
  bio: string;
  updated_at: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  duration: string;
  location?: string;
  bullets: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  year: string;
  gpa?: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  techStack: string[];
  link?: string;
  bullets: string[];
}

export interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
  summary: string;
  skills: string[];
  experience: ExperienceItem[];
  internships: ExperienceItem[];
  projects: ProjectItem[];
  education: EducationItem[];
  certifications: string[];
  achievements: string[];
  sectionsFound: string[];
  wordCount: number;
  estimatedPages: number;
}

export interface ResumeRecord {
  id: string;
  user_id: string;
  title: string;
  file_name: string;
  file_type: string;
  file_size: number;
  raw_text: string;
  parsed_json: ParsedResume;
  builder_json: BuilderResume | null;
  created_at: string;
  updated_at: string;
}

export interface BuilderResume extends ParsedResume {
  template: "executive" | "modern" | "minimal";
  accentColor: string;
  fontFamily: "sans" | "serif" | "mono";
  fontSize: "sm" | "md" | "lg";
  lineSpacing: "compact" | "normal" | "relaxed";
  sectionOrder: Array<
    "summary" | "skills" | "experience" | "internships" | "projects" | "education" | "certifications" | "achievements"
  >;
}

export interface QualityIssue {
  id: string;
  category:
    | "grammar"
    | "formatting"
    | "sentence_structure"
    | "weak_verbs"
    | "missing_metrics"
    | "irrelevant"
    | "repetition"
    | "length"
    | "organization"
    | "ats_formatting";
  severity: "high" | "medium" | "low";
  title: string;
  detail: string;
  excerpt?: string;
}

export interface QualityReport {
  issues: QualityIssue[];
  weakVerbsFound: string[];
  repeatedWords: Array<{ word: string; count: number }>;
  quantifiedBulletsCount: number;
  totalBulletsCount: number;
  avgSentenceLength: number;
  atsFormattingWarnings: string[];
  readabilityGrade: string;
}

export interface ATSScoreBreakdown {
  overall_score: number;
  keywords_score: number; // /25
  experience_score: number; // /20
  formatting_score: number; // /20
  relevance_score: number; // /20
  education_score: number; // /10
  grammar_score: number; // /5
  strengths: string[];
  weaknesses: string[];
  missing_keywords: string[];
  critical_issues: string[];
  recommendations: string[];
  disclaimer: string;
}

export interface JobMatchReport {
  compatibilityPercentage: number;
  matchingSkills: string[];
  missingSkills: string[];
  relevantExperience: string[];
  missingQualifications: string[];
  importantKeywords: string[];
  recommendedProjects: Array<{
    title: string;
    description: string;
    skillsCovered: string[];
  }>;
  skillsToLearn: Array<{
    skill: string;
    priority: "high" | "medium" | "low";
    reason: string;
  }>;
  profileComparison: Array<{
    dimension: string;
    candidateStatus: string;
    idealRequirement: string;
    matchLevel: "strong" | "partial" | "gap";
  }>;
}

export interface CareerReadinessBreakdown {
  overallScore: number;
  resumeQuality: number;
  technicalSkills: number;
  projectExperience: number;
  interviewPrep: number;
  jobCompatibility: number;
  explanation: string;
  nextBestActions: string[];
  disclaimer: string;
}

export interface ResumeSuggestionRecord {
  id: string;
  scan_id: string;
  resume_id: string;
  section: string;
  issue_type: string;
  original_text: string;
  suggested_text: string;
  rationale: string;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
}

export interface RoadmapPhase {
  phaseNumber: number;
  title: string;
  subtitle: string;
  focusAreas: string[];
  milestone: string;
}

export interface RoadmapTaskRecord {
  id: string;
  roadmap_id: string;
  phase_number: number;
  phase_title: string;
  week_number: number;
  title: string;
  description: string;
  resource_title: string;
  resource_url: string;
  milestone: string;
  completed: boolean;
  completed_at: string | null;
}

export interface CareerRoadmapRecord {
  id: string;
  user_id: string;
  scan_id: string | null;
  target_role: string;
  duration_days: 30 | 60 | 90;
  summary: string;
  phases_json: RoadmapPhase[];
  created_at: string;
  tasks?: RoadmapTaskRecord[];
}

export interface InterviewQuestionRecord {
  id: string;
  session_id: string;
  category: "technical" | "hr" | "resume" | "project" | "scenario" | "coding";
  difficulty: "easy" | "medium" | "hard";
  question: string;
  sample_answer: string;
  evaluation_criteria: string[];
  user_answer: string;
  ai_feedback: string;
  score: number;
}

export interface InterviewSessionRecord {
  id: string;
  user_id: string;
  resume_id: string | null;
  target_role: string;
  mode: "practice" | "mock";
  overall_score: number;
  created_at: string;
  questions?: InterviewQuestionRecord[];
}
