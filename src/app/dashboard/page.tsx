"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  FileEdit,
  Info,
  MessageSquareCode,
  ScanSearch,
  Sparkles,
  TrendingUp,
  Wand2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { ScoreRing } from "@/components/ScoreRing";
import { getCached, setCached } from "@/lib/clientCache";

interface DashboardScan {
  id: string;
  target_role: string;
  career_readiness_score: number;
  created_at: string;
  file_name: string;
  ats_score: {
    overall_score: number;
    keywords_score: number;
    experience_score: number;
    formatting_score: number;
    relevance_score: number;
    education_score: number;
    grammar_score: number;
    recommendations: string[];
    disclaimer: string;
  };
  readiness_breakdown: {
    explanation: string;
    nextBestActions: string[];
    disclaimer: string;
  };
}

interface DashboardRoadmap {
  id: string;
  target_role: string;
  duration_days: number;
  tasks: Array<{ id: string; completed: boolean }>;
}

export default function DashboardPage() {
  const cachedScan = getCached<{ scan: DashboardScan | null; scans: DashboardScan[] }>("api:scan");
  const cachedRm = getCached<{ roadmap: DashboardRoadmap | null }>("api:roadmap");
  const [latestScan, setLatestScan] = useState<DashboardScan | null>(cachedScan?.scan || null);
  const [scans, setScans] = useState<DashboardScan[]>(cachedScan?.scans || []);
  const [roadmap, setRoadmap] = useState<DashboardRoadmap | null>(cachedRm?.roadmap || null);
  const [loading, setLoading] = useState(!cachedScan && !cachedRm);

  useEffect(() => {
    Promise.all([
      fetch("/api/scan").then((r) => (r.ok ? r.json() : { scan: null, scans: [] })),
      fetch("/api/roadmap").then((r) => (r.ok ? r.json() : { roadmap: null })),
    ])
      .then(([scanData, rmData]) => {
        if (scanData.scan) {
          setCached("api:scan", scanData);
          setLatestScan(scanData.scan);
          setScans(scanData.scans || []);
        }
        if (rmData.roadmap) {
          setCached("api:roadmap", rmData);
          setRoadmap(rmData.roadmap);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const completedTasks = roadmap?.tasks?.filter((t) => t.completed).length || 0;
  const totalTasks = roadmap?.tasks?.length || 0;
  const roadmapPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const chartData = latestScan
    ? [
        { name: "Keywords (25)", pct: Math.round((latestScan.ats_score.keywords_score / 25) * 100) },
        { name: "Experience (20)", pct: Math.round((latestScan.ats_score.experience_score / 20) * 100) },
        { name: "Format (20)", pct: Math.round((latestScan.ats_score.formatting_score / 20) * 100) },
        { name: "Relevance (20)", pct: Math.round((latestScan.ats_score.relevance_score / 20) * 100) },
        { name: "Education (10)", pct: Math.round((latestScan.ats_score.education_score / 10) * 100) },
        { name: "Grammar (5)", pct: Math.round((latestScan.ats_score.grammar_score / 5) * 100) },
      ]
    : [];

  return (
    <AppShell
      title="Career Command Center"
      subtitle="Track your ATS compatibility, career readiness, and roadmap milestones."
      actions={
        <Link
          href="/scanner"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-500 transition"
        >
          <ScanSearch className="h-3.5 w-3.5" />
          New Resume Scan
        </Link>
      }
    >
      {loading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Metrics Row */}
          <div className="grid gap-6 md:grid-cols-3">
            {/* ATS Score Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Latest ATS Score
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-700">
                    {latestScan ? latestScan.target_role : "No scan run yet"}
                  </p>
                </div>
                <ScoreRing score={latestScan?.ats_score.overall_score ?? 0} size={88} label="ATS" />
              </div>
              <p className="mt-4 flex items-start gap-1.5 text-[11px] text-slate-500">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-500" />
                Estimated compatibility score based on formatting, keywords &amp; structure — not an employer&apos;s proprietary ATS.
              </p>
            </div>

            {/* Career Readiness Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Career Readiness
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-700">
                    Skills, Projects &amp; Prep
                  </p>
                </div>
                <ScoreRing
                  score={latestScan?.career_readiness_score ?? 0}
                  size={88}
                  label="READY"
                  color="#6366F1"
                />
              </div>
              <p className="mt-4 text-[11px] text-slate-500">
                Measures preparation readiness across resume quality, technical skills, projects, and interview practice. Not a hiring prediction.
              </p>
            </div>

            {/* Roadmap Progress Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Roadmap Progress
                  </p>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-600">
                    {roadmap ? `${roadmap.duration_days}-Day Plan` : "Not Started"}
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900">{roadmapPct}%</p>
                <p className="text-xs text-slate-500">
                  {totalTasks > 0
                    ? `${completedTasks} of ${totalTasks} weekly tasks completed`
                    : "Generate your 6-phase personalized roadmap"}
                </p>
                <div className="mt-3 h-2 w-full rounded-full bg-slate-100">
                  <div
                    className="h-2 rounded-full bg-blue-600 transition-all"
                    style={{ width: `${roadmapPct}%` }}
                  />
                </div>
              </div>
              <Link
                href="/roadmap"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
              >
                {roadmap ? "Continue Roadmap" : "Generate Career Roadmap"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { href: "/scanner", title: "Scan Resume", desc: "Upload PDF/DOCX & match JD", icon: ScanSearch },
              { href: "/studio", title: "Improvement Studio", desc: "Accept AI bullet rewrites", icon: Wand2 },
              { href: "/builder", title: "Resume Builder", desc: "Edit & export PDF / DOCX", icon: FileEdit },
              { href: "/interview", title: "Interview Prep", desc: "Practice Q&A with feedback", icon: MessageSquareCode },
            ].map((qa) => {
              const Icon = qa.icon;
              return (
                <Link
                  key={qa.href}
                  href={qa.href}
                  className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-blue-300 hover:shadow-sm"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{qa.title}</p>
                    <p className="text-xs text-slate-500">{qa.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Analytics + Recommendations */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">ATS Category Breakdown (%)</h2>
                  <p className="text-xs text-slate-500">Normalized percentage across all 6 ATS scoring pillars</p>
                </div>
                <TrendingUp className="h-4 w-4 text-blue-600" />
              </div>
              {latestScan ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748B" }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#64748B" }} />
                      <Tooltip />
                      <Bar dataKey="pct" fill="#2563EB" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center">
                  <Sparkles className="mb-2 h-6 w-6 text-blue-500" />
                  <p className="text-sm font-medium text-slate-700">No resume scans yet</p>
                  <p className="mt-1 text-xs text-slate-500">Upload a resume in the Scanner to see your category analytics.</p>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <h2 className="text-base font-semibold text-slate-900">Recommended Next Steps</h2>
              <p className="mt-0.5 text-xs text-slate-500">Highest-leverage improvements from your latest analysis</p>
              <div className="mt-4 space-y-3">
                {(latestScan?.readiness_breakdown?.nextBestActions ||
                  latestScan?.ats_score?.recommendations || [
                    "Upload your resume in the Resume Scanner to receive tailored recommendations.",
                    "Paste a target job description to uncover missing keywords.",
                    "Generate a 30/60/90-day Career Roadmap to bridge skill gaps.",
                  ]
                )
                  .slice(0, 4)
                  .map((rec, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                        {i + 1}
                      </span>
                      <span>{rec}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* Scan History */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Resume Scan History</h2>
              <Link href="/scanner" className="text-xs font-semibold text-blue-600 hover:underline">
                Run New Scan
              </Link>
            </div>
            {scans.length === 0 ? (
              <p className="text-sm text-slate-500">You haven&apos;t scanned any resumes yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="pb-3 font-medium">Resume</th>
                      <th className="pb-3 font-medium">Target Role</th>
                      <th className="pb-3 font-medium">ATS Score</th>
                      <th className="pb-3 font-medium">Readiness</th>
                      <th className="pb-3 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {scans.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-3 font-medium text-slate-900">{s.file_name}</td>
                        <td className="py-3 text-slate-600">{s.target_role}</td>
                        <td className="py-3">
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                            {s.ats_score.overall_score}/100
                          </span>
                        </td>
                        <td className="py-3 text-slate-700">{s.career_readiness_score}/100</td>
                        <td className="py-3 text-xs text-slate-500">
                          {new Date(s.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
