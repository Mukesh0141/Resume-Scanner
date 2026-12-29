import type { ParsedResume } from "@/types";
import { callGroqJSON } from "./groqClient";

export interface GeneratedInterviewQuestion {
  category: "technical" | "hr" | "resume" | "project" | "scenario" | "coding";
  difficulty: "easy" | "medium" | "hard";
  question: string;
  sample_answer: string;
  evaluation_criteria: string[];
}

export async function generateInterviewQuestions(
  targetRole: string,
  parsed?: ParsedResume | null
): Promise<GeneratedInterviewQuestion[]> {
  const projectName = parsed?.projects[0]?.name || "your flagship project";
  const topSkill = parsed?.skills[0] || "your primary programming language";
  const expRole = parsed?.experience[0]?.role || parsed?.internships[0]?.role || "your recent work";

  const groqRes = await callGroqJSON<{ questions?: GeneratedInterviewQuestion[] }>(
    `You are a senior technical interviewer. Generate 8 realistic interview questions for "${targetRole}" covering technical, hr, resume, project, scenario, and coding categories.
Return JSON: { "questions": [{ "category": "technical"|"hr"|"resume"|"project"|"scenario"|"coding", "difficulty": "easy"|"medium"|"hard", "question": string, "sample_answer": string, "evaluation_criteria": string[] }] }`,
    JSON.stringify({
      targetRole,
      skills: parsed?.skills.slice(0, 12) || [],
      projects: parsed?.projects.map((p) => p.name).slice(0, 3) || [],
      experience: parsed?.experience.map((e) => e.role).slice(0, 2) || [],
    })
  );

  if (groqRes?.questions && groqRes.questions.length >= 4) {
    return groqRes.questions.slice(0, 8);
  }

  return [
    {
      category: "technical",
      difficulty: "medium",
      question: `For a ${targetRole} role, how do you design and debug a performance bottleneck in a ${topSkill}-based system?`,
      sample_answer: `I start by reproducing and measuring the bottleneck using profiling or query/network logs rather than guessing. Then I isolate whether the constraint is CPU, memory, I/O, or database queries, apply targeted optimizations (such as indexing, caching, or batching), and verify the improvement with before/after benchmarks.`,
      evaluation_criteria: [
        "Measures before optimizing (profiling/logging)",
        "Identifies root cause layer (DB, network, compute)",
        "Explains trade-offs and post-fix verification",
      ],
    },
    {
      category: "project",
      difficulty: "medium",
      question: `Walk me through the architecture of ${projectName}. What was the hardest technical trade-off you made?`,
      sample_answer: `In ${projectName}, I separated the core business logic from data access so each layer could be tested independently. The toughest trade-off was choosing simplicity and fast iteration initially while keeping interfaces clean enough to swap storage or caching later.`,
      evaluation_criteria: [
        "Clear high-level architecture explanation",
        "Articulates a real trade-off with pros/cons",
        "Explains what they would improve with more time",
      ],
    },
    {
      category: "resume",
      difficulty: "easy",
      question: `Looking at your background in ${expRole}, what accomplishment are you most proud of and how did you measure its success?`,
      sample_answer: `I focused on turning a manual or error-prone workflow into a repeatable, reliable process. By breaking the work into milestones, collaborating with stakeholders, and validating outputs with concrete checks, we reduced rework and improved turnaround consistency.`,
      evaluation_criteria: [
        "Specificity to actual resume experience",
        "Clear personal ownership ('I' vs 'we')",
        "Concrete outcome or quality indicator",
      ],
    },
    {
      category: "coding",
      difficulty: "medium",
      question: `Write or explain an algorithm to find the top K most frequent skills or keywords from a stream of job descriptions, including time and space complexity.`,
      sample_answer: `Use a hash map to count frequencies in O(N) time, then maintain a min-heap of size K (or bucket sort by frequency) to extract the top K items in O(N log K) time and O(U) space where U is unique keywords.`,
      evaluation_criteria: [
        "Correct data structure choice (hash map + heap/bucket sort)",
        "Accurate Big-O time and space complexity",
        "Handles edge cases (K > unique items, ties, empty input)",
      ],
    },
    {
      category: "scenario",
      difficulty: "hard",
      question: `Imagine a production feature you shipped for ${targetRole} starts failing for 15% of users right before a major demo. Walk me through your first 30 minutes.`,
      sample_answer: `First, check error monitoring and recent deployments to assess blast radius and whether a safe rollback or feature-flag toggle restores stability immediately. Communicate status clearly to stakeholders, capture failing request context, and only ship a forward fix once verified in staging.`,
      evaluation_criteria: [
        "Prioritizes user/system stability (rollback/flag)",
        "Structured triage using logs and recent changes",
        "Proactive stakeholder communication",
      ],
    },
    {
      category: "hr",
      difficulty: "easy",
      question: `Why are you targeting ${targetRole}, and how does your preparation so far align with what teams need on day one?`,
      sample_answer: `I enjoy solving end-to-end problems where engineering rigor meets measurable user impact. Through my projects and continuous skill-building in ${parsed?.skills.slice(0, 3).join(", ") || "core technologies"}, I've built a foundation where I can ramp up quickly and contribute reliably.`,
      evaluation_criteria: [
        "Authentic motivation tied to the role",
        "Connects past work/projects to role needs",
        "Concise, confident delivery (60–90 seconds)",
      ],
    },
  ];
}

export async function evaluateInterviewAnswer(
  question: string,
  criteria: string[],
  userAnswer: string,
  targetRole: string
): Promise<{ score: number; feedback: string }> {
  const trimmed = userAnswer.trim();
  if (trimmed.length < 15) {
    return {
      score: 20,
      feedback: "Your answer is too brief. Aim for 3–5 structured sentences covering context, your specific action, technical reasoning, and outcome.",
    };
  }

  const groqEval = await callGroqJSON<{ score?: number; feedback?: string }>(
    `You are an interview coach evaluating a candidate's answer for "${targetRole}".
Score 0-100 and give constructive, specific feedback referencing the evaluation criteria.
Return JSON: { "score": number, "feedback": string }`,
    JSON.stringify({ question, criteria, userAnswer: trimmed })
  );

  if (groqEval && typeof groqEval.score === "number" && groqEval.feedback) {
    return {
      score: Math.max(0, Math.min(100, Math.round(groqEval.score))),
      feedback: groqEval.feedback,
    };
  }

  // Deterministic rubric evaluation
  const words = trimmed.split(/\s+/).length;
  let score = 45;
  if (words >= 35) score += 15;
  if (words >= 70) score += 10;
  if (/\b(because|trade-off|measure|metric|test|verify|scale|latency|impact|result)\b/i.test(trimmed)) {
    score += 15;
  }
  if (/\b(first|then|finally|architecture|step)\b/i.test(trimmed)) {
    score += 10;
  }
  score = Math.min(95, score);

  const feedbackParts: string[] = [];
  if (words < 35) {
    feedbackParts.push("Expand your explanation with concrete technical details and an example.");
  } else {
    feedbackParts.push("Good depth and clarity in your response.");
  }
  if (!/\b(because|trade-off|measure|metric|result|impact)\b/i.test(trimmed)) {
    feedbackParts.push("Explicitly state trade-offs and how you measured or verified the outcome.");
  }
  feedbackParts.push(`Key rubric checkpoints to cover: ${criteria.join("; ")}.`);

  return { score, feedback: feedbackParts.join(" ") };
}
