"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, RotateCcw, Sparkles, Wand2, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { getCached, invalidateCache, setCached } from "@/lib/clientCache";
import type { ParsedResume, ResumeSuggestionRecord } from "@/types";

export default function StudioPage() {
  const cached = getCached<{ scan: { suggestions?: ResumeSuggestionRecord[]; parsed_resume?: ParsedResume; target_role?: string } | null }>("api:scan");
  const [suggestions, setSuggestions] = useState<ResumeSuggestionRecord[]>(cached?.scan?.suggestions || []);
  const [parsedResume, setParsedResume] = useState<ParsedResume | null>(cached?.scan?.parsed_resume || null);
  const [targetRole, setTargetRole] = useState(cached?.scan?.target_role || "");
  const [loading, setLoading] = useState(!cached);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/scan")
      .then((r) => (r.ok ? r.json() : { scan: null }))
      .then((d) => {
        if (d.scan) {
          setCached("api:scan", d);
          setSuggestions(d.scan.suggestions || []);
          setParsedResume(d.scan.parsed_resume || null);
          setTargetRole(d.scan.target_role || "");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleAction(id: string, status: "accepted" | "rejected" | "pending") {
    setUpdatingId(id);
    setSuggestions((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
    invalidateCache("api:scan");
    invalidateCache("api:resumes");
    try {
      await fetch(`/api/suggestions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
    } finally {
      setUpdatingId(null);
    }
  }

  const acceptedCount = suggestions.filter((s) => s.status === "accepted").length;

  return (
    <AppShell
      title="AI Resume Improvement Studio"
      subtitle="Review side-by-side AI rewrites grounded strictly in your real experience. Accept or reject each change."
      actions={
        <Link
          href="/builder"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition"
        >
          Open in Resume Builder <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : suggestions.length === 0 ? (
        <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Wand2 className="mb-3 h-10 w-10 text-blue-600" />
          <h2 className="text-lg font-semibold text-slate-900">No improvement suggestions yet</h2>
          <p className="mt-2 max-w-md text-sm text-slate-500">
            Scan a resume first so our AI Improvement Engine can analyze your bullets and summary.
          </p>
          <Link
            href="/scanner"
            className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
          >
            Go to Resume Scanner
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Suggestions List */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Target Role: {targetRole}
                </p>
                <p className="text-sm font-semibold text-slate-900">
                  {acceptedCount} of {suggestions.length} improvements accepted into your Resume Builder
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                <Sparkles className="h-3.5 w-3.5" /> Factual Mode
              </span>
            </div>

            {suggestions.map((sug) => (
              <div
                key={sug.id}
                className={`rounded-2xl border bg-white p-5 shadow-xs transition ${
                  sug.status === "accepted"
                    ? "border-emerald-300 bg-emerald-50/20"
                    : sug.status === "rejected"
                      ? "border-slate-200 opacity-65"
                      : "border-slate-200"
                }`}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                      {sug.section}
                    </span>
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                      {sug.issue_type}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                      sug.status === "accepted"
                        ? "bg-emerald-100 text-emerald-800"
                        : sug.status === "rejected"
                          ? "bg-slate-200 text-slate-700"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {sug.status}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-rose-200/70 bg-rose-50/40 p-3.5">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-rose-700">
                      Before (Original)
                    </p>
                    <p className="text-xs leading-relaxed text-slate-700">{sug.original_text}</p>
                  </div>
                  <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-3.5">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      After (AI Improved)
                    </p>
                    <p className="text-xs leading-relaxed text-slate-900">{sug.suggested_text}</p>
                  </div>
                </div>

                <p className="mt-3 text-xs text-slate-500">
                  <strong className="text-slate-700">Why:</strong> {sug.rationale}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    disabled={updatingId === sug.id || sug.status === "accepted"}
                    onClick={() => handleAction(sug.id, "accepted")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" /> Accept
                  </button>
                  <button
                    disabled={updatingId === sug.id || sug.status === "rejected"}
                    onClick={() => handleAction(sug.id, "rejected")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" /> Reject
                  </button>
                  {sug.status !== "pending" && (
                    <button
                      disabled={updatingId === sug.id}
                      onClick={() => handleAction(sug.id, "pending")}
                      className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-800"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Right: Original Parsed Resume Snapshot */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5 lg:sticky lg:top-24 lg:self-start">
            <h3 className="text-sm font-semibold text-slate-900">Original Resume Snapshot</h3>
            <p className="mt-0.5 text-xs text-slate-500">Extracted content from your uploaded file</p>
            {parsedResume && (
              <div className="mt-4 max-h-[580px] space-y-4 overflow-y-auto pr-2 text-xs text-slate-700">
                <div className="border-b border-slate-100 pb-3">
                  <p className="text-sm font-bold text-slate-900">{parsedResume.name}</p>
                  <p className="text-slate-500">
                    {[parsedResume.email, parsedResume.phone, parsedResume.location].filter(Boolean).join(" • ")}
                  </p>
                </div>
                {parsedResume.summary && (
                  <div>
                    <p className="font-semibold text-slate-900">Summary</p>
                    <p className="mt-1 leading-relaxed">{parsedResume.summary}</p>
                  </div>
                )}
                {parsedResume.skills.length > 0 && (
                  <div>
                    <p className="font-semibold text-slate-900">Skills</p>
                    <p className="mt-1">{parsedResume.skills.join(", ")}</p>
                  </div>
                )}
                {parsedResume.experience.length > 0 && (
                  <div>
                    <p className="font-semibold text-slate-900">Experience</p>
                    {parsedResume.experience.map((e) => (
                      <div key={e.id} className="mt-2">
                        <p className="font-medium text-slate-800">{e.role} {e.company && `— ${e.company}`}</p>
                        <ul className="mt-1 list-disc pl-4 space-y-1">
                          {e.bullets.map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
                {parsedResume.projects.length > 0 && (
                  <div>
                    <p className="font-semibold text-slate-900">Projects</p>
                    {parsedResume.projects.map((p) => (
                      <div key={p.id} className="mt-2">
                        <p className="font-medium text-slate-800">{p.name}</p>
                        <ul className="mt-1 list-disc pl-4 space-y-1">
                          {p.bullets.map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
