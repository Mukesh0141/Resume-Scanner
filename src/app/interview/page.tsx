"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  Loader2,
  MessageSquareCode,
  Send,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { getCached, setCached } from "@/lib/clientCache";
import type { InterviewSessionRecord } from "@/types";

export default function InterviewPage() {
  const cached = getCached<{ session: InterviewSessionRecord | null }>("api:interview");
  const [session, setSession] = useState<InterviewSessionRecord | null>(cached?.session || null);
  const [targetRole, setTargetRole] = useState(cached?.session?.target_role || "");
  const [mode, setMode] = useState<"practice" | "mock">("practice");
  const [loading, setLoading] = useState(!cached);
  const [generating, setGenerating] = useState(false);
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [revealedSample, setRevealedSample] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("/api/interview")
      .then((r) => (r.ok ? r.json() : { session: null }))
      .then((d) => {
        if (d.session) {
          setCached("api:interview", d);
          setSession(d.session);
          setTargetRole(d.session.target_role);
          const initDrafts: Record<string, string> = {};
          for (const q of d.session.questions || []) {
            initDrafts[q.id] = q.user_answer || "";
          }
          setDrafts(initDrafts);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole: targetRole.trim() || undefined, mode }),
      });
      if (res.ok) {
        const data = await res.json();
        setSession(data.session);
        setTargetRole(data.session.target_role);
        setDrafts({});
        setRevealedSample({});
      }
    } finally {
      setGenerating(false);
    }
  }

  async function handleEvaluate(questionId: string) {
    const answer = drafts[questionId] || "";
    if (!answer.trim()) return;
    setEvaluatingId(questionId);
    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "evaluate", questionId, userAnswer: answer }),
      });
      if (res.ok && session) {
        const data = await res.json();
        setSession({
          ...session,
          overall_score: data.overallScore,
          questions: session.questions?.map((q) =>
            q.id === questionId
              ? { ...q, user_answer: answer, ai_feedback: data.feedback, score: data.score }
              : q
          ),
        });
      }
    } finally {
      setEvaluatingId(null);
    }
  }

  return (
    <AppShell
      title="AI Interview Preparation"
      subtitle="Practice role-specific technical, project, resume, coding, scenario, and HR questions."
    >
      <form
        onSubmit={handleGenerate}
        className="mb-6 flex flex-wrap items-end gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="min-w-[220px] flex-1">
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">Target Job Role</label>
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g., Backend Software Engineer"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">Mode</label>
          <div className="flex rounded-xl border border-slate-200 p-1">
            {(["practice", "mock"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                  mode === m ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        <button
          type="submit"
          disabled={generating}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
        >
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Generate Question Set
        </button>
      </form>

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : !session ? (
        <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <MessageSquareCode className="mb-3 h-10 w-10 text-blue-600" />
          <h2 className="text-lg font-semibold text-slate-900">Start your interview prep session</h2>
          <p className="mt-2 max-w-md text-sm text-slate-500">
            Generate a personalized question bank based on your uploaded resume and target job role.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-6 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Active Session • {session.mode.toUpperCase()}
              </p>
              <p className="text-base font-bold text-slate-900">{session.target_role}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Session Avg Score</p>
              <p className="text-2xl font-bold text-blue-600">{session.overall_score}/100</p>
            </div>
          </div>

          {session.questions?.map((q, idx) => (
            <div key={q.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold uppercase text-white">
                    Q{idx + 1} • {q.category}
                  </span>
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-semibold capitalize text-blue-700">
                    {q.difficulty}
                  </span>
                </div>
                {q.score > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Score: {q.score}/100
                  </span>
                )}
              </div>

              <h3 className="text-base font-semibold text-slate-900">{q.question}</h3>

              <div className="text-xs text-slate-500">
                <strong>Evaluation Criteria:</strong> {q.evaluation_criteria.join(" • ")}
              </div>

              <textarea
                rows={4}
                value={drafts[q.id] ?? q.user_answer ?? ""}
                onChange={(e) => setDrafts({ ...drafts, [q.id]: e.target.value })}
                placeholder="Type your structured answer here (context, action, trade-offs, measurable outcome)..."
                className="w-full rounded-xl border border-slate-200 p-3.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              />

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => handleEvaluate(q.id)}
                  disabled={evaluatingId === q.id}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  {evaluatingId === q.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Evaluate Answer
                </button>
                <button
                  type="button"
                  onClick={() => setRevealedSample({ ...revealedSample, [q.id]: !revealedSample[q.id] })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {revealedSample[q.id] ? "Hide Sample Answer" : "View Sample Answer"}
                </button>
              </div>

              {q.ai_feedback && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 text-xs text-slate-800">
                  <strong className="text-blue-800">AI Feedback:</strong> {q.ai_feedback}
                </div>
              )}

              {revealedSample[q.id] && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                  <strong className="text-slate-900">Sample Strong Answer:</strong> {q.sample_answer}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
