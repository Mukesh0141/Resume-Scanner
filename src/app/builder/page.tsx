"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileDown,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { getCached, setCached } from "@/lib/clientCache";
import type { BuilderResume } from "@/types";

const EMPTY_BUILDER: BuilderResume = {
  name: "Your Full Name",
  email: "you@example.com",
  phone: "+1 555-0100",
  location: "City, Country",
  linkedin: "",
  github: "",
  portfolio: "",
  summary: "Results-oriented professional focused on building scalable, high-impact software solutions.",
  skills: ["TypeScript", "React", "Python", "SQL", "Docker"],
  experience: [],
  internships: [],
  projects: [],
  education: [],
  certifications: [],
  achievements: [],
  sectionsFound: [],
  wordCount: 0,
  estimatedPages: 1,
  template: "modern",
  accentColor: "#2563EB",
  fontFamily: "sans",
  fontSize: "md",
  lineSpacing: "normal",
  sectionOrder: [
    "summary",
    "skills",
    "experience",
    "internships",
    "projects",
    "education",
    "certifications",
    "achievements",
  ],
};

export default function BuilderPage() {
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [builder, setBuilder] = useState<BuilderResume>(EMPTY_BUILDER);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState<"pdf" | "docx" | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [newSkill, setNewSkill] = useState("");

  useEffect(() => {
    const cached = getCached<{ resumes: Array<{ id: string; builder_json?: BuilderResume; parsed_json?: BuilderResume }> }>("api:resumes");
    const cachedLatest = cached?.resumes?.[0];
    if (cachedLatest) {
      setResumeId(cachedLatest.id);
      setBuilder(cachedLatest.builder_json || { ...EMPTY_BUILDER, ...cachedLatest.parsed_json });
    }

    fetch("/api/resumes")
      .then((r) => (r.ok ? r.json() : { resumes: [] }))
      .then((d) => {
        const latest = d.resumes?.[0];
        if (latest) {
          setCached("api:resumes", d);
          setResumeId(latest.id);
          setBuilder(latest.builder_json || { ...EMPTY_BUILDER, ...latest.parsed_json });
        }
      });
  }, []);

  async function handleSave() {
    if (!resumeId) {
      setStatusMsg("Upload a resume in the Scanner first to link it to your account.");
      return;
    }
    setSaving(true);
    setStatusMsg("");
    try {
      const res = await fetch(`/api/resumes/${resumeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ builder_json: builder }),
      });
      setStatusMsg(res.ok ? "Saved changes to database." : "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  async function handleExport(format: "pdf" | "docx") {
    setExporting(format);
    setStatusMsg("");
    try {
      const res = await fetch("/api/resumes/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format, resume: builder }),
      });
      if (!res.ok) {
        setStatusMsg("Export failed.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(builder.name || "Resume").replace(/\s+/g, "_")}_ATS.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(null);
    }
  }

  function moveSection(index: number, dir: -1 | 1) {
    const next = [...builder.sectionOrder];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setBuilder({ ...builder, sectionOrder: next });
  }

  const fontClass =
    builder.fontFamily === "serif"
      ? "font-serif"
      : builder.fontFamily === "mono"
        ? "font-mono"
        : "font-sans";
  const sizeClass =
    builder.fontSize === "sm" ? "text-[11px]" : builder.fontSize === "lg" ? "text-[13px]" : "text-xs";
  const spacingClass =
    builder.lineSpacing === "compact"
      ? "leading-snug"
      : builder.lineSpacing === "relaxed"
        ? "leading-relaxed"
        : "leading-normal";

  return (
    <AppShell
      title="ATS Resume Builder"
      subtitle="Edit sections, reorder layout, customize typography, and export ATS-friendly PDF or DOCX."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save
          </button>
          <button
            onClick={() => handleExport("docx")}
            disabled={exporting !== null}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            {exporting === "docx" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileDown className="h-3.5 w-3.5" />}
            Export DOCX
          </button>
          <button
            onClick={() => handleExport("pdf")}
            disabled={exporting !== null}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
          >
            {exporting === "pdf" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Export PDF
          </button>
        </div>
      }
    >
      {statusMsg && (
        <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-medium text-blue-800">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Controls & Editor */}
        <div className="space-y-5 lg:col-span-5">
          {/* Template & Typography */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">Template &amp; Typography</h2>
            <div className="grid grid-cols-3 gap-2">
              {(["modern", "executive", "minimal"] as const).map((tpl) => (
                <button
                  key={tpl}
                  onClick={() => setBuilder({ ...builder, template: tpl })}
                  className={`rounded-xl border py-2 text-xs font-semibold capitalize ${
                    builder.template === tpl
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {tpl}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={builder.fontFamily}
                onChange={(e) => setBuilder({ ...builder, fontFamily: e.target.value as BuilderResume["fontFamily"] })}
                className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
              >
                <option value="sans">Sans-Serif</option>
                <option value="serif">Serif</option>
                <option value="mono">Monospace</option>
              </select>
              <select
                value={builder.fontSize}
                onChange={(e) => setBuilder({ ...builder, fontSize: e.target.value as BuilderResume["fontSize"] })}
                className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
              >
                <option value="sm">Small Text</option>
                <option value="md">Medium Text</option>
                <option value="lg">Large Text</option>
              </select>
              <select
                value={builder.lineSpacing}
                onChange={(e) => setBuilder({ ...builder, lineSpacing: e.target.value as BuilderResume["lineSpacing"] })}
                className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
              >
                <option value="compact">Compact</option>
                <option value="normal">Normal</option>
                <option value="relaxed">Relaxed</option>
              </select>
            </div>
          </div>

          {/* Header Details */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Contact Header</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                value={builder.name}
                onChange={(e) => setBuilder({ ...builder, name: e.target.value })}
                placeholder="Full Name"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                value={builder.email}
                onChange={(e) => setBuilder({ ...builder, email: e.target.value })}
                placeholder="Email"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                value={builder.phone}
                onChange={(e) => setBuilder({ ...builder, phone: e.target.value })}
                placeholder="Phone"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                value={builder.location}
                onChange={(e) => setBuilder({ ...builder, location: e.target.value })}
                placeholder="Location"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Summary */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5">
            <h2 className="text-sm font-semibold text-slate-900">Professional Summary</h2>
            <textarea
              rows={3}
              value={builder.summary}
              onChange={(e) => setBuilder({ ...builder, summary: e.target.value })}
              className="w-full rounded-xl border border-slate-200 p-3 text-xs"
            />
          </div>

          {/* Skills */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Technical Skills</h2>
            <div className="flex gap-2">
              <input
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="Add skill (e.g., Docker)"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (newSkill.trim()) {
                    setBuilder({ ...builder, skills: [...builder.skills, newSkill.trim()] });
                    setNewSkill("");
                  }
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {builder.skills.map((sk, idx) => (
                <span
                  key={`${sk}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                >
                  {sk}
                  <button
                    onClick={() =>
                      setBuilder({ ...builder, skills: builder.skills.filter((_, i) => i !== idx) })
                    }
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Section Reordering */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5">
            <h2 className="text-sm font-semibold text-slate-900">Section Order</h2>
            <div className="space-y-1.5">
              {builder.sectionOrder.map((sec, idx) => (
                <div
                  key={sec}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs capitalize"
                >
                  <span className="font-medium text-slate-700">{sec}</span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => moveSection(idx, -1)}
                      disabled={idx === 0}
                      className="rounded p-1 hover:bg-slate-200 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => moveSection(idx, 1)}
                      disabled={idx === builder.sectionOrder.length - 1}
                      className="rounded p-1 hover:bg-slate-200 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Live ATS Preview Sheet */}
        <div className="lg:col-span-7">
          <div
            className={`min-h-[760px] rounded-2xl border border-slate-200 bg-white p-8 shadow-sm ${fontClass} ${sizeClass} ${spacingClass}`}
          >
            <div
              className={`border-b pb-4 ${
                builder.template === "executive"
                  ? "border-slate-900 text-center"
                  : builder.template === "minimal"
                    ? "border-slate-200"
                    : "border-blue-600"
              }`}
            >
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{builder.name}</h1>
              <p className="mt-1 text-slate-600">
                {[builder.email, builder.phone, builder.location, builder.linkedin, builder.github]
                  .filter(Boolean)
                  .join("  |  ")}
              </p>
            </div>

            <div className="mt-5 space-y-5">
              {builder.sectionOrder.map((sec) => {
                if (sec === "summary" && builder.summary) {
                  return (
                    <section key={sec}>
                      <h2 className="mb-1.5 border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-700">
                        Professional Summary
                      </h2>
                      <p className="text-slate-700">{builder.summary}</p>
                    </section>
                  );
                }
                if (sec === "skills" && builder.skills.length > 0) {
                  return (
                    <section key={sec}>
                      <h2 className="mb-1.5 border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-700">
                        Technical Skills
                      </h2>
                      <p className="text-slate-700">{builder.skills.join(" • ")}</p>
                    </section>
                  );
                }
                if (sec === "experience" && builder.experience.length > 0) {
                  return (
                    <section key={sec}>
                      <h2 className="mb-2 border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-700">
                        Work Experience
                      </h2>
                      <div className="space-y-3">
                        {builder.experience.map((exp) => (
                          <div key={exp.id}>
                            <div className="flex justify-between font-semibold text-slate-900">
                              <span>{exp.role}{exp.company && ` — ${exp.company}`}</span>
                              <span className="font-normal text-slate-500">{exp.duration}</span>
                            </div>
                            <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-700">
                              {exp.bullets.map((b, i) => (
                                <li key={i}>{b}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                }
                if (sec === "internships" && builder.internships.length > 0) {
                  return (
                    <section key={sec}>
                      <h2 className="mb-2 border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-700">
                        Internships
                      </h2>
                      <div className="space-y-3">
                        {builder.internships.map((intern) => (
                          <div key={intern.id}>
                            <div className="flex justify-between font-semibold text-slate-900">
                              <span>{intern.role}{intern.company && ` — ${intern.company}`}</span>
                              <span className="font-normal text-slate-500">{intern.duration}</span>
                            </div>
                            <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-700">
                              {intern.bullets.map((b, i) => (
                                <li key={i}>{b}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                }
                if (sec === "projects" && builder.projects.length > 0) {
                  return (
                    <section key={sec}>
                      <h2 className="mb-2 border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-700">
                        Projects
                      </h2>
                      <div className="space-y-3">
                        {builder.projects.map((proj) => (
                          <div key={proj.id}>
                            <p className="font-semibold text-slate-900">
                              {proj.name}{" "}
                              {proj.techStack.length > 0 && (
                                <span className="font-normal text-blue-700">
                                  ({proj.techStack.join(", ")})
                                </span>
                              )}
                            </p>
                            <ul className="mt-1 list-disc pl-4 space-y-0.5 text-slate-700">
                              {proj.bullets.map((b, i) => (
                                <li key={i}>{b}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                }
                if (sec === "education" && builder.education.length > 0) {
                  return (
                    <section key={sec}>
                      <h2 className="mb-2 border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-700">
                        Education
                      </h2>
                      {builder.education.map((edu) => (
                        <div key={edu.id} className="flex justify-between text-slate-800">
                          <span>
                            <strong>{edu.degree}</strong> {edu.institution && `— ${edu.institution}`}
                            {edu.gpa && ` (GPA: ${edu.gpa})`}
                          </span>
                          <span className="text-slate-500">{edu.year}</span>
                        </div>
                      ))}
                    </section>
                  );
                }
                if (sec === "certifications" && builder.certifications.length > 0) {
                  return (
                    <section key={sec}>
                      <h2 className="mb-1.5 border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-700">
                        Certifications
                      </h2>
                      <ul className="list-disc pl-4 text-slate-700">
                        {builder.certifications.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </section>
                  );
                }
                if (sec === "achievements" && builder.achievements.length > 0) {
                  return (
                    <section key={sec}>
                      <h2 className="mb-1.5 border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-700">
                        Achievements
                      </h2>
                      <ul className="list-disc pl-4 text-slate-700">
                        {builder.achievements.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </section>
                  );
                }
                return null;
              })}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
