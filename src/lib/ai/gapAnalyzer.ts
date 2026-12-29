import type {
  ATSScoreBreakdown,
  CareerReadinessBreakdown,
  JobMatchReport,
  ParsedResume,
} from "@/types";

export function calculateCareerReadiness(
  parsed: ParsedResume,
  ats: ATSScoreBreakdown,
  jobMatch: JobMatchReport,
  interviewAvgScore = 0
): CareerReadinessBreakdown {
  const resumeQuality = ats.overall_score;
  const technicalSkills = Math.min(
    100,
    Math.round(
      (jobMatch.matchingSkills.length / Math.max(1, jobMatch.importantKeywords.length)) * 100
    )
  );
  const projectExperience = Math.min(
    100,
    parsed.experience.length * 35 + parsed.internships.length * 25 + parsed.projects.length * 20
  );
  const interviewPrep = interviewAvgScore > 0 ? interviewAvgScore : 35; // baseline before mock practice
  const jobCompatibility = jobMatch.compatibilityPercentage;

  const overallScore = Math.round(
    resumeQuality * 0.25 +
      technicalSkills * 0.25 +
      projectExperience * 0.2 +
      interviewPrep * 0.15 +
      jobCompatibility * 0.15
  );

  const nextBestActions: string[] = [];
  if (ats.overall_score < 75) {
    nextBestActions.push("Apply AI suggestions in the Improvement Studio to lift your ATS score above 75.");
  }
  if (jobMatch.missingSkills.length > 0) {
    nextBestActions.push(`Close top skill gaps: ${jobMatch.missingSkills.slice(0, 3).join(", ")}.`);
  }
  if (parsed.projects.length < 2) {
    nextBestActions.push("Build and deploy at least 2 role-aligned portfolio projects with README documentation.");
  }
  if (interviewAvgScore < 60) {
    nextBestActions.push("Complete a mock interview session in Interview Prep to raise your readiness score.");
  }

  return {
    overallScore,
    resumeQuality,
    technicalSkills,
    projectExperience,
    interviewPrep,
    jobCompatibility,
    explanation:
      "Career Readiness is a weighted composite of Resume Quality (25%), Technical Skills Coverage (25%), Practical Project/Work Experience (20%), Interview Preparation (15%), and Job Description Compatibility (15%).",
    nextBestActions,
    disclaimer:
      "This score measures preparation readiness across skills, resume clarity, and interview practice. It does not predict hiring outcomes.",
  };
}
