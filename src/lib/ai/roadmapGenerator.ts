import type { JobMatchReport, ParsedResume, RoadmapPhase } from "@/types";
import { callGroqJSON } from "./groqClient";

export interface GeneratedTaskInput {
  phase_number: number;
  phase_title: string;
  week_number: number;
  title: string;
  description: string;
  resource_title: string;
  resource_url: string;
  milestone: string;
}

export interface GeneratedRoadmapPlan {
  summary: string;
  phases: RoadmapPhase[];
  tasks: GeneratedTaskInput[];
}

export async function generateCareerRoadmap(
  parsed: ParsedResume,
  targetRole: string,
  jobMatch: JobMatchReport,
  durationDays: 30 | 60 | 90
): Promise<GeneratedRoadmapPlan> {
  const totalWeeks = durationDays === 30 ? 4 : durationDays === 60 ? 8 : 12;
  const missingTop = jobMatch.missingSkills.slice(0, 6);
  const topProject = jobMatch.recommendedProjects[0];
  const secondProject = jobMatch.recommendedProjects[1] || jobMatch.recommendedProjects[0];

  const groqPlan = await callGroqJSON<GeneratedRoadmapPlan>(
    `You are a senior technical career coach. Create a ${durationDays}-day (${totalWeeks}-week) personalized career roadmap for a candidate targeting "${targetRole}".
Include all 6 phases:
1: Foundation
2: Technical Skills
3: Practical Experience
4: Resume & Portfolio
5: Interview Preparation
6: Job Application Strategy
Return JSON with:
{
  "summary": string,
  "phases": [{ "phaseNumber": 1..6, "title": string, "subtitle": string, "focusAreas": string[], "milestone": string }],
  "tasks": [{ "phase_number": 1..6, "phase_title": string, "week_number": 1..${totalWeeks}, "title": string, "description": string, "resource_title": string, "resource_url": string, "milestone": string }]
}
Provide at least 12 concrete, actionable tasks distributed across all 6 phases.`,
    JSON.stringify({
      targetRole,
      currentSkills: parsed.skills.slice(0, 20),
      missingSkills: missingTop,
      education: parsed.education,
      experienceCount: parsed.experience.length + parsed.internships.length,
      projectsCount: parsed.projects.length,
    })
  );

  if (groqPlan?.phases?.length === 6 && groqPlan?.tasks?.length >= 8) {
    return groqPlan;
  }

  const w = (fraction: number) => Math.max(1, Math.min(totalWeeks, Math.ceil(totalWeeks * fraction)));

  const phases: RoadmapPhase[] = [
    {
      phaseNumber: 1,
      title: "Foundation",
      subtitle: "Core concepts, mental models, and role fundamentals",
      focusAreas: ["Core CS / domain fundamentals", "Workflow & tooling setup", "Gap triage"],
      milestone: `Baseline fluency in ${targetRole} core principles`,
    },
    {
      phaseNumber: 2,
      title: "Technical Skills",
      subtitle: "Languages, frameworks, and missing stack competencies",
      focusAreas: missingTop.length > 0 ? missingTop : ["System Design", "Testing", "Cloud & CI/CD"],
      milestone: `Hands-on proficiency in ${missingTop.slice(0, 3).join(", ") || "core stack"}`,
    },
    {
      phaseNumber: 3,
      title: "Practical Experience",
      subtitle: "Beginner-to-advanced portfolio builds & GitHub execution",
      focusAreas: [topProject?.title || "Capstone Build", "Clean Git history", "Live deployment"],
      milestone: "2 deployed, documented projects on GitHub",
    },
    {
      phaseNumber: 4,
      title: "Resume & Portfolio",
      subtitle: "ATS optimization, LinkedIn positioning, and portfolio site",
      focusAreas: ["ATS-friendly formatting", "LinkedIn headline & About", "GitHub README polish"],
      milestone: "80+ ATS compatibility score & updated public profiles",
    },
    {
      phaseNumber: 5,
      title: "Interview Preparation",
      subtitle: "Technical, HR, project deep-dives, and mock rounds",
      focusAreas: ["STAR behavioral stories", "Role technical Q&A", "Timed problem solving"],
      milestone: "Pass 3 mock interview rounds with structured feedback",
    },
    {
      phaseNumber: 6,
      title: "Job Application Strategy",
      subtitle: "Targeted outreach, referrals, and structured follow-ups",
      focusAreas: ["Company target list", "Referral messaging", "Application tracking"],
      milestone: "Consistent weekly pipeline of tailored applications & referrals",
    },
  ];

  const tasks: GeneratedTaskInput[] = [
    {
      phase_number: 1,
      phase_title: "Foundation",
      week_number: w(0.08),
      title: `Audit ${targetRole} core concepts & baseline`,
      description: `Review core fundamentals expected for ${targetRole} and map your existing ${parsed.skills.slice(0, 4).join(", ") || "skills"} against job requirements.`,
      resource_title: "roadmap.sh Developer Roadmaps",
      resource_url: "https://roadmap.sh",
      milestone: "Completed personal skill inventory",
    },
    {
      phase_number: 1,
      phase_title: "Foundation",
      week_number: w(0.15),
      title: "Master version control & clean documentation habits",
      description: "Standardize Git branching, commit messages, and architecture diagrams for upcoming projects.",
      resource_title: "GitHub Skills Interactive Courses",
      resource_url: "https://skills.github.com",
      milestone: "Clean Git workflow ready",
    },
    {
      phase_number: 2,
      phase_title: "Technical Skills",
      week_number: w(0.25),
      title: `Learn priority missing skill: ${missingTop[0] || "TypeScript / SQL"}`,
      description: `Complete structured drills and build a focused mini-module using ${missingTop[0] || "TypeScript & SQL"}.`,
      resource_title: "MDN / Official Documentation",
      resource_url: "https://developer.mozilla.org",
      milestone: `Built working mini-module with ${missingTop[0] || "core stack"}`,
    },
    {
      phase_number: 2,
      phase_title: "Technical Skills",
      week_number: w(0.35),
      title: `Deepen ${missingTop.slice(1, 3).join(" & ") || "Testing & API Design"}`,
      description: "Practice real-world patterns, error handling, and automated testing around your target stack.",
      resource_title: "freeCodeCamp Curriculum",
      resource_url: "https://www.freecodecamp.org",
      milestone: "Passed self-assessment exercises",
    },
    {
      phase_number: 3,
      phase_title: "Practical Experience",
      week_number: w(0.45),
      title: `Build Project 1: ${topProject?.title || "Role-Aligned Capstone"}`,
      description: topProject?.description || `Build a production-style project tailored to ${targetRole} with tests and deployment.`,
      resource_title: "Vercel / Render Deployment Docs",
      resource_url: "https://vercel.com/docs",
      milestone: "Project 1 deployed with live URL",
    },
    {
      phase_number: 3,
      phase_title: "Practical Experience",
      week_number: w(0.58),
      title: `Build Project 2: ${secondProject?.title || "System Integration Project"}`,
      description: secondProject?.description || "Implement an intermediate-to-advanced project showcasing architecture decisions.",
      resource_title: "System Design Primer",
      resource_url: "https://github.com/donnemartin/system-design-primer",
      milestone: "Project 2 live + README benchmarks",
    },
    {
      phase_number: 4,
      phase_title: "Resume & Portfolio",
      week_number: w(0.68),
      title: "Upgrade resume with Studio & Builder",
      description: "Accept factual bullet improvements, add your new projects, and export a clean ATS-friendly PDF & DOCX.",
      resource_title: "CareerPulse Resume Studio",
      resource_url: "/studio",
      milestone: "ATS score >= 80",
    },
    {
      phase_number: 4,
      phase_title: "Resume & Portfolio",
      week_number: w(0.75),
      title: "Optimize LinkedIn & GitHub profile",
      description: "Align LinkedIn headline with target role, pin top 3 repositories with screenshots, and publish a concise portfolio.",
      resource_title: "GitHub Profile README Guide",
      resource_url: "https://docs.github.com/en/account-and-profile",
      milestone: "LinkedIn & GitHub aligned",
    },
    {
      phase_number: 5,
      phase_title: "Interview Preparation",
      week_number: w(0.83),
      title: "Practice technical & project deep-dive Q&A",
      description: "Prepare 2-minute architecture walkthroughs for each project and solve role-relevant technical questions.",
      resource_title: "CareerPulse Interview Prep",
      resource_url: "/interview",
      milestone: "Completed 10+ technical & project answers",
    },
    {
      phase_number: 5,
      phase_title: "Interview Preparation",
      week_number: w(0.9),
      title: "Run timed HR & scenario mock interviews",
      description: "Structure 5 STAR behavioral stories (ownership, conflict, failure, impact, ambiguity) and evaluate answers.",
      resource_title: "STAR Method Guide",
      resource_url: "https://www.indeed.com/career-advice/interviewing/how-to-use-the-star-interview-response-technique",
      milestone: "Scored 75%+ in mock interview evaluation",
    },
    {
      phase_number: 6,
      phase_title: "Job Application Strategy",
      week_number: w(0.95),
      title: "Build target company list & referral outreach",
      description: "Shortlist 20 target companies, tailor your resume per JD, and send concise referral requests to alumni/engineers.",
      resource_title: "LinkedIn Jobs & Wellfound",
      resource_url: "https://www.linkedin.com/jobs",
      milestone: "10+ tailored applications & 5 referral messages sent",
    },
    {
      phase_number: 6,
      phase_title: "Job Application Strategy",
      week_number: totalWeeks,
      title: "Execute follow-ups & iterate from feedback",
      description: "Send polite 5-day follow-ups, log interview questions after each call, and refine weak areas.",
      resource_title: "Huntr Job Tracker",
      resource_url: "https://huntr.co",
      milestone: "Active weekly interview pipeline",
    },
  ];

  return {
    summary: `A structured ${durationDays}-day (${totalWeeks}-week) roadmap tailored to bridge your current profile (${parsed.skills.slice(0, 5).join(", ") || "foundational skills"}) to ${targetRole} readiness.`,
    phases,
    tasks,
  };
}
