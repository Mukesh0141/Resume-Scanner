"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Compass,
  ExternalLink,
  Loader2,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { getCached, invalidateCache, setCached } from "@/lib/clientCache";
import type { CareerRoadmapRecord } from "@/types";

export default function RoadmapPage() {
  const cached = getCached<{ roadmap: CareerRoadmapRecord | null }>("api:roadmap");
  const [roadmap, setRoadmap] = useState<CareerRoadmapRecord | null>(cached?.roadmap || null);
  const [durationDays, setDurationDays] = useState<30 | 60 | 90>(cached?.roadmap?.duration_days || 60);
  const [targetRole, setTargetRole] = useState(cached?.roadmap?.target_role || "");
  const [loading, setLoading] = useState(!cached);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetch("/api/roadmap")
      .then((r) => (r.ok ? r.json() : { roadmap: null }))
      .then((d) => {
        if (d.roadmap) {
          setCached("api:roadmap", d);
          setRoadmap(d.roadmap);
          setTargetRole(d.roadmap.target_role);
          setDurationDays(d.roadmap.duration_days);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          durationDays,
          targetRole: targetRole.trim() || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setRoadmap(data.roadmap);
        setTargetRole(data.roadmap.target_role);
        setCached("api:roadmap", { roadmap: data.roadmap });
      }
    } finally {
      setGenerating(false);
    }
  }

  async function toggleTask(taskId: string, current: boolean) {
    if (!roadmap) return;
    const nextCompleted = !current;
    const updated = {
      ...roadmap,
      tasks: roadmap.tasks?.map((t) =>
        t.id === taskId ? { ...t, completed: nextCompleted } : t
      ),
    };
    setRoadmap(updated);
    setCached("api:roadmap", { roadmap: updated });
    invalidateCache("api:roadmap");

    await fetch("/api/roadmap", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId, completed: nextCompleted }),
    });
  }

  const tasks = roadmap?.tasks || [];
  const completedCount = tasks.filter((t) => t.completed).length;
  const pct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <AppShell
      title="Personalized Career Roadmap"
      subtitle="A structured 6-phase 30/60/90-day plan built from your resume gaps and target role."
    >
      {/* Generator Bar */}
      <form
        onSubmit={handleGenerate}
        className="mb-6 flex flex-wrap items-end gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="min-w-[220px] flex-1">
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">Target Role</label>
          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g., Full Stack Developer, Data Analyst"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">Plan Duration</label>
          <div className="flex rounded-xl border border-slate-200 p-1">
            {([30, 60, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDurationDays(d)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  durationDays === d ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {d} Days
              </button>
            ))}
          </div>
        </div>
        <button
          type="submit"
          disabled={generating}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 transition"
        >
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {roadmap ? "Regenerate Roadmap" : "Generate Roadmap"}
        </button>
      </form>

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : !roadmap ? (
        <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Compass className="mb-3 h-10 w-10 text-blue-600" />
          <h2 className="text-lg font-semibold text-slate-900">Build your personalized roadmap</h2>
          <p className="mt-2 max-w-md text-sm text-slate-500">
            Choose a 30, 60, or 90-day horizon above and click Generate Roadmap to create your 6-phase action plan.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Progress Banner */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="rounded-full bg-blue-50 px-3 py-0.5 text-xs font-semibold text-blue-700">
                  {roadmap.duration_days}-Day Plan • {roadmap.target_role}
                </span>
                <p className="mt-2 text-sm text-slate-700">{roadmap.summary}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-slate-900">{pct}%</p>
                <p className="text-xs text-slate-500">
                  {completedCount}/{tasks.length} tasks done
                </p>
              </div>
            </div>
            <div className="mt-4 h-2.5 w-full rounded-full bg-slate-100">
              <div className="h-2.5 rounded-full bg-blue-600 transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>

          {/* 6 Phases */}
          <div className="space-y-5">
            {roadmap.phases_json.map((phase) => {
              const phaseTasks = tasks.filter((t) => t.phase_number === phase.phaseNumber);
              return (
                <div key={phase.phaseNumber} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                        Phase {phase.phaseNumber}
                      </span>
                      <h3 className="text-lg font-bold text-slate-900">{phase.title}</h3>
                      <p className="text-xs text-slate-500">{phase.subtitle}</p>
                    </div>
                    <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
                      Milestone: {phase.milestone}
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
                    {phaseTasks.map((task) => (
                      <div
                        key={task.id}
                        className={`flex items-start gap-3.5 rounded-xl border p-4 transition ${
                          task.completed
                            ? "border-emerald-200 bg-emerald-50/30"
                            : "border-slate-200 bg-slate-50/60"
                        }`}
                      >
                        <button
                          onClick={() => toggleTask(task.id, task.completed)}
                          className="mt-0.5 text-blue-600 hover:scale-105 transition"
                          aria-label={`Mark ${task.title} as ${task.completed ? "incomplete" : "complete"}`}
                        >
                          {task.completed ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          ) : (
                            <Circle className="h-5 w-5 text-slate-400" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p
                              className={`text-sm font-semibold ${
                                task.completed ? "line-through text-slate-500" : "text-slate-900"
                              }`}
                            >
                              {task.title}
                            </p>
                            <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 border border-slate-200">
                              Week {task.week_number}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">{task.description}</p>
                          <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px]">
                            {task.resource_title && (
                              <a
                                href={task.resource_url}
                                target={task.resource_url.startsWith("http") ? "_blank" : undefined}
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                              >
                                Resource: {task.resource_title}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            {task.milestone && (
                              <span className="text-slate-500">Goal: {task.milestone}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </AppShell>
  );
}
