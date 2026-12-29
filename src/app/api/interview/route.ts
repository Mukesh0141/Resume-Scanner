import { NextResponse } from "next/server";
import { createId, getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { evaluateInterviewAnswer, generateInterviewQuestions } from "@/lib/ai/interviewEngine";
import type { ParsedResume } from "@/types";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const sessions = db
    .prepare("SELECT * FROM interview_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 15")
    .all(user.id) as Array<Record<string, unknown>>;

  const enriched = sessions.map((s) => {
    const questions = db
      .prepare("SELECT * FROM interview_questions WHERE session_id = ?")
      .all(s.id as string) as Array<Record<string, unknown>>;
    return {
      ...s,
      questions: questions.map((q) => ({
        ...q,
        evaluation_criteria: JSON.parse(q.evaluation_criteria as string),
      })),
    };
  });

  return NextResponse.json({ session: enriched[0] || null, sessions: enriched });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();

    // Action 1: Evaluate an answer
    if (body.action === "evaluate") {
      const { questionId, userAnswer } = body as { questionId: string; userAnswer: string };
      const db = getDb();
      const qRow = db
        .prepare(
          `SELECT iq.*, isess.target_role, isess.id as sess_id
           FROM interview_questions iq
           JOIN interview_sessions isess ON isess.id = iq.session_id
           WHERE iq.id = ? AND isess.user_id = ?`
        )
        .get(questionId, user.id) as
        | {
            id: string;
            sess_id: string;
            question: string;
            evaluation_criteria: string;
            target_role: string;
          }
        | undefined;

      if (!qRow) return NextResponse.json({ error: "Question not found" }, { status: 404 });

      const criteria = JSON.parse(qRow.evaluation_criteria) as string[];
      const result = await evaluateInterviewAnswer(
        qRow.question,
        criteria,
        userAnswer || "",
        qRow.target_role
      );

      db.prepare("UPDATE interview_questions SET user_answer = ?, ai_feedback = ?, score = ? WHERE id = ?").run(
        userAnswer,
        result.feedback,
        result.score,
        qRow.id
      );

      const avgRow = db
        .prepare("SELECT AVG(score) as avg_score FROM interview_questions WHERE session_id = ? AND score > 0")
        .get(qRow.sess_id) as { avg_score: number | null };

      const overallScore = avgRow?.avg_score ? Math.round(avgRow.avg_score) : result.score;
      db.prepare("UPDATE interview_sessions SET overall_score = ? WHERE id = ?").run(overallScore, qRow.sess_id);

      return NextResponse.json({ score: result.score, feedback: result.feedback, overallScore });
    }

    // Action 2: Generate a new interview session
    const db = getDb();
    const latestResume = db
      .prepare("SELECT * FROM resumes WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1")
      .get(user.id) as Record<string, unknown> | undefined;

    const profile = db
      .prepare("SELECT target_role FROM user_profiles WHERE user_id = ?")
      .get(user.id) as { target_role?: string } | undefined;

    const targetRole = (body.targetRole as string)?.trim() || profile?.target_role || "Software Engineer";
    const mode = body.mode === "mock" ? "mock" : "practice";
    const parsedResume: ParsedResume | null = latestResume
      ? JSON.parse(latestResume.parsed_json as string)
      : null;

    const questions = await generateInterviewQuestions(targetRole, parsedResume);
    const sessionId = createId("int");
    const now = new Date().toISOString();

    db.prepare(
      "INSERT INTO interview_sessions (id, user_id, resume_id, target_role, mode, overall_score, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)"
    ).run(sessionId, user.id, (latestResume?.id as string) || null, targetRole, mode, now);

    const insertQ = db.prepare(
      `INSERT INTO interview_questions (id, session_id, category, difficulty, question, sample_answer, evaluation_criteria, user_answer, ai_feedback, score)
       VALUES (?, ?, ?, ?, ?, ?, ?, '', '', 0)`
    );

    const savedQuestions = questions.map((q) => {
      const qid = createId("iq");
      insertQ.run(
        qid,
        sessionId,
        q.category,
        q.difficulty,
        q.question,
        q.sample_answer,
        JSON.stringify(q.evaluation_criteria)
      );
      return {
        id: qid,
        session_id: sessionId,
        ...q,
        user_answer: "",
        ai_feedback: "",
        score: 0,
      };
    });

    return NextResponse.json({
      session: {
        id: sessionId,
        user_id: user.id,
        resume_id: (latestResume?.id as string) || null,
        target_role: targetRole,
        mode,
        overall_score: 0,
        created_at: now,
        questions: savedQuestions,
      },
    });
  } catch (err) {
    console.error("Interview API error:", err);
    return NextResponse.json({ error: "Interview generation failed." }, { status: 500 });
  }
}
