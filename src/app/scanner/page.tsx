"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Info,
  Loader2,
  ScanSearch,
  Target,
  UploadCloud,
  XCircle,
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
import type {
  ATSScoreBreakdown,
  CareerReadinessBreakdown,
  JobMatchReport,
  ParsedResume,
  QualityReport,
} from "@/types";

interface ScanResultPayload {
  id: string;
  resume_id: string;
  target_role: string;
  career_readiness_score: number;
  readiness_breakdown: CareerReadinessBreakdown;
  quality_report: QualityReport;
  job_match_report: JobMatchReport;
  parsed_resume: ParsedResume;
  ats_score: ATSScoreBreakdown;
}

interface SavedResumeOption {
  id: string;
  file_name: string;
  created_at: string;
}

export default function ScannerPage() {
  const [file, setFile] = useState<File | null>(null);
  const [savedResumes, setSavedResumes] = useState<SavedResumeOption[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");
  const [scanResult, setScanResult] = useState<ScanResultPayload | null>(null);
  const [activeTab, setActiveTab] = useState<"ats" | "matching" | "quality" | "parsed">("ats");

  useEffect(() => {
    const cachedResumes = getCached<{ resumes: SavedResumeOption[] }>("api:resumes");
    const cachedScan = getCached<{ scan: ScanResultPayload | null }>("api:scan");
    if (cachedResumes) setSavedResumes(cachedResumes.resumes || []);
    if (cachedScan?.scan) {
      setScanResult(cachedScan.scan);
      setTargetRole(cachedScan.scan.target_role || "");
    }

    fetch("/api/resumes")
      .then((r) => (r.ok ? r.json() : { resumes: [] }))
      .then((d) => {
        if (d.resumes && d.resumes.length > 0) {
          setCached("api:resumes", d);
          setSavedResumes(d.resumes);
        }
      });

    fetch("/api/scan")
      .then((r) => (r.ok ? r.json() : { scan: null }))
      .then((d) => {
        if (d.scan) {
          setCached("api:scan", d);
          setScanResult(d.scan);
          setTargetRole(d.scan.target_role || "");
        }
      });
  }, []);

  async function handleScan(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!file && !selectedResumeId) {
      setError("Please upload a PDF, DOCX, or DOC resume (or select a previously uploaded resume).");
      return;
    }
    if (!targetRole.trim()) {
      setError("Please enter your target job role.");
      return;
    }

    setScanning(true);
    try {
      const formData = new FormData();
      if (file) formData.append("file", file);
      if (!file && selectedResumeId) formData.append("resumeId", selectedResumeId);
      formData.append("targetRole", targetRole.trim());
      formData.append("jobDescription", jobDescription.trim());
      formData.append("jobUrl", jobUrl.trim());

      const res = await fetch("/api/scan", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Scan failed.");
        return;
      }
      setScanResult(data.scan);
      setActiveTab("ats");
      const prevScans = getCached<{ scan: ScanResultPayload | null; scans: ScanResultPayload[] }>("api:scan")?.scans || [];
      const updatedScans = [data.scan, ...prevScans.filter((s) => s.id !== data.scan.id)].slice(0, 20);
      setCached("api:scan", { scan: data.scan, scans: updatedScans });
      // Refresh saved resumes list
      const rList = await fetch("/api/resumes").then((r) => r.json());
      if (rList.resumes && rList.resumes.length > 0) {
        setCached("api:resumes", rList);
        setSavedResumes(rList.resumes);
      }
    } catch {
      setError("Network error while analyzing your resume.");
    } finally {
      setScanning(false);
    }
  }

  const categoryChart = scanResult
    ? [
        { category: "Keywords", score: scanResult.ats_score.keywords_score, max: 25 },
        { category: "Experience", score: scanResult.ats_score.experience_score, max: 20 },
        { category: "Formatting", score: scanResult.ats_score.formatting_score, max: 20 },
        { category: "Relevance", score: scanResult.ats_score.relevance_score, max: 20 },
        { category: "Education", score: scanResult.ats_score.education_score, max: 10 },
        { category: "Grammar", score: scanResult.ats_score.grammar_score, max: 5 },
      ]
    : [];

  return (
    <AppShell
      title="AI Resume Scanner & ATS Analyzer"
      subtitle="Upload your resume, match it against a target job description, and uncover actionable gaps."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Upload & Job Input Form */}
        <form
          onSubmit={handleScan}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-4 lg:self-start"
        >
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              1. Upload Resume (PDF, DOCX, DOC)
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-blue-400 hover:bg-blue-50/30">
              <UploadCloud className="mb-2 h-7 w-7 text-blue-600" />
              <span className="text-xs font-semibold text-slate-800">
                {file ? file.name : "Click to choose PDF, DOCX, or DOC"}
              </span>
              <span className="mt-1 text-[11px] text-slate-500">Max file size 5 MB</span>
              <input
                type="file"
                accept=".pdf,.docx,.doc"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setFile(f);
                  if (f) setSelectedResumeId("");
                }}
              />
            </label>

            {savedResumes.length > 0 && (
              <div className="mt-3">
                <label className="mb-1 block text-[11px] font-medium text-slate-500">
                  Or re-scan a saved resume:
                </label>
                <select
                  value={selectedResumeId}
                  onChange={(e) => {
                    setSelectedResumeId(e.target.value);
                    if (e.target.value) setFile(null);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">-- Select saved resume --</option>
                  {savedResumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.file_name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              2. Target Job Role *
            </label>
            <div className="relative">
              <Target className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                required
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g., Full Stack Software Engineer"
                className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              3. Job Description (Recommended)
            </label>
            <textarea
              rows={5}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job requirements, skills, and responsibilities..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Job Posting URL (Optional)
            </label>
            <input
              type="url"
              value={jobUrl}
              onChange={(e) => setJobUrl(e.target.value)}
              placeholder="https://company.com/careers/role"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={scanning}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 disabled:opacity-60 transition"
          >
            {scanning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Resume...
              </>
            ) : (
              <>
                <ScanSearch className="h-4 w-4" />
                Run ATS &amp; Job Match Scan
              </>
            )}
          </button>
        </form>

        {/* Right: Results Panel */}
        <div className="space-y-6 lg:col-span-8">
          {!scanResult ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <FileText className="mb-3 h-10 w-10 text-blue-500" />
              <h2 className="text-lg font-semibold text-slate-900">Ready to audit your resume</h2>
              <p className="mt-2 max-w-md text-sm text-slate-500">
                Upload your PDF, DOCX, or DOC resume on the left and enter your target role to get your 100-point ATS breakdown, missing keywords, and improvement plan.
              </p>
            </div>
          ) : (
            <>
              {/* Score Header Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-6">
                  <div className="flex items-center gap-5">
                    <ScoreRing score={scanResult.ats_score.overall_score} size={104} label="ATS" />
                    <div>
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                        {scanResult.target_role}
                      </span>
                      <h2 className="mt-1.5 text-xl font-bold text-slate-900">
                        ATS Compatibility: {scanResult.ats_score.overall_score}/100
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Job Match: <strong className="text-slate-800">{scanResult.job_match_report.compatibilityPercentage}%</strong> • Career Readiness:{" "}
                        <strong className="text-slate-800">{scanResult.career_readiness_score}/100</strong>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href="/studio"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      Fix in Studio <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href="/roadmap"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      View Roadmap
                    </Link>
                  </div>
                </div>
                <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                  <span>{scanResult.ats_score.disclaimer}</span>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-1.5">
                {[
                  { id: "ats", label: "ATS Breakdown" },
                  { id: "matching", label: "Job Description Match" },
                  { id: "quality", label: `Quality Audit (${scanResult.quality_report.issues.length})` },
                  { id: "parsed", label: "Extracted Resume Data" },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id as typeof activeTab)}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                      activeTab === t.id
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Tab 1: ATS Breakdown */}
              {activeTab === "ats" && (
                <div className="space-y-6">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h3 className="mb-4 text-sm font-semibold text-slate-900">Category-Wise Score</h3>
                      <div className="space-y-3">
                        {categoryChart.map((c) => (
                          <div key={c.category}>
                            <div className="mb-1 flex justify-between text-xs">
                              <span className="font-medium text-slate-700">{c.category}</span>
                              <span className="font-semibold text-slate-900">
                                {c.score} / {c.max}
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100">
                              <div
                                className="h-2 rounded-full bg-blue-600"
                                style={{ width: `${Math.round((c.score / c.max) * 100)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h3 className="mb-4 text-sm font-semibold text-slate-900">Visual Distribution</h3>
                      <div className="h-52">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={categoryChart} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                            <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                            <YAxis tick={{ fontSize: 10 }} />
                            <Tooltip />
                            <Bar dataKey="score" fill="#2563EB" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
                      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-900">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Strengths
                      </h3>
                      <ul className="space-y-2 text-xs text-emerald-900">
                        {scanResult.ats_score.strengths.map((s, i) => (
                          <li key={i}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5">
                      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-900">
                        <AlertTriangle className="h-4 w-4 text-amber-600" /> Weaknesses &amp; Critical Issues
                      </h3>
                      <ul className="space-y-2 text-xs text-amber-900">
                        {[...scanResult.ats_score.weaknesses, ...scanResult.ats_score.critical_issues].map((w, i) => (
                          <li key={i}>• {w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <h3 className="mb-3 text-sm font-semibold text-slate-900">Missing Keywords</h3>
                    <div className="flex flex-wrap gap-2">
                      {scanResult.ats_score.missing_keywords.length === 0 ? (
                        <span className="text-xs text-emerald-600">Great! All core target keywords matched.</span>
                      ) : (
                        scanResult.ats_score.missing_keywords.map((kw) => (
                          <span
                            key={kw}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700"
                          >
                            {kw}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Job Description Match */}
              {activeTab === "matching" && (
                <div className="space-y-6">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                      <h3 className="mb-3 text-sm font-semibold text-emerald-800">
                        Matching Skills ({scanResult.job_match_report.matchingSkills.length})
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {scanResult.job_match_report.matchingSkills.map((s) => (
                          <span key={s} className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                            ✓ {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                      <h3 className="mb-3 text-sm font-semibold text-rose-800">
                        Missing Skills ({scanResult.job_match_report.missingSkills.length})
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {scanResult.job_match_report.missingSkills.map((s) => (
                          <span key={s} className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
                            ✕ {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Profile Comparison Table */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <h3 className="mb-4 text-sm font-semibold text-slate-900">
                      Current Profile vs Ideal Job Requirements
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="pb-2.5 font-semibold">Dimension</th>
                            <th className="pb-2.5 font-semibold">Your Profile</th>
                            <th className="pb-2.5 font-semibold">Ideal Target</th>
                            <th className="pb-2.5 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {scanResult.job_match_report.profileComparison.map((row) => (
                            <tr key={row.dimension}>
                              <td className="py-3 font-medium text-slate-900">{row.dimension}</td>
                              <td className="py-3 text-slate-600">{row.candidateStatus}</td>
                              <td className="py-3 text-slate-600">{row.idealRequirement}</td>
                              <td className="py-3">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                    row.matchLevel === "strong"
                                      ? "bg-emerald-50 text-emerald-700"
                                      : row.matchLevel === "partial"
                                        ? "bg-amber-50 text-amber-700"
                                        : "bg-rose-50 text-rose-700"
                                  }`}
                                >
                                  {row.matchLevel.toUpperCase()}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Recommended Projects */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <h3 className="mb-4 text-sm font-semibold text-slate-900">Recommended Projects to Build</h3>
                    <div className="grid gap-4 md:grid-cols-2">
                      {scanResult.job_match_report.recommendedProjects.map((p) => (
                        <div key={p.title} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                          <h4 className="text-sm font-semibold text-slate-900">{p.title}</h4>
                          <p className="mt-1.5 text-xs text-slate-600">{p.description}</p>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {p.skillsCovered.map((sk) => (
                              <span key={sk} className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Quality Audit */}
              {activeTab === "quality" && (
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex flex-wrap gap-4 border-b border-slate-100 pb-4 text-xs text-slate-600">
                    <span>Readability: <strong className="text-slate-900">{scanResult.quality_report.readabilityGrade}</strong></span>
                    <span>Quantified Bullets: <strong className="text-slate-900">{scanResult.quality_report.quantifiedBulletsCount}/{scanResult.quality_report.totalBulletsCount}</strong></span>
                    <span>Avg Line Length: <strong className="text-slate-900">{scanResult.quality_report.avgSentenceLength} words</strong></span>
                  </div>
                  {scanResult.quality_report.issues.map((issue) => (
                    <div
                      key={issue.id}
                      className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                    >
                      {issue.severity === "high" ? (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      )}
                      <div>
                        <p className="text-xs font-semibold text-slate-900">{issue.title}</p>
                        <p className="mt-1 text-xs text-slate-600">{issue.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Tab 4: Extracted Resume Data */}
              {activeTab === "parsed" && (
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-700">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div><strong>Name:</strong> {scanResult.parsed_resume.name}</div>
                    <div><strong>Email:</strong> {scanResult.parsed_resume.email || "Not found"}</div>
                    <div><strong>Phone:</strong> {scanResult.parsed_resume.phone || "Not found"}</div>
                    <div><strong>Word Count:</strong> {scanResult.parsed_resume.wordCount} ({scanResult.parsed_resume.estimatedPages} page)</div>
                  </div>
                  <div>
                    <strong>Extracted Skills ({scanResult.parsed_resume.skills.length}):</strong>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {scanResult.parsed_resume.skills.map((s) => (
                        <span key={s} className="rounded bg-slate-100 px-2 py-0.5 text-[11px]">{s}</span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <strong>Sections Detected:</strong> {scanResult.parsed_resume.sectionsFound.join(", ") || "None"}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
