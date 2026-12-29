"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Save, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";

interface SavedResume {
  id: string;
  title: string;
  file_name: string;
  file_type: string;
  file_size: number;
  created_at: string;
}

export default function SettingsPage() {
  const [name, setName] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [experienceLevel, setExperienceLevel] = useState<"student" | "fresher" | "mid" | "senior">("fresher");
  const [location, setLocation] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [bio, setBio] = useState("");
  const [resumes, setResumes] = useState<SavedResume[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) setName(d.user.name || "");
        if (d?.profile) {
          setTargetRole(d.profile.target_role || "");
          setExperienceLevel(d.profile.experience_level || "fresher");
          setLocation(d.profile.location || "");
          setLinkedinUrl(d.profile.linkedin_url || "");
          setGithubUrl(d.profile.github_url || "");
          setPortfolioUrl(d.profile.portfolio_url || "");
          setBio(d.profile.bio || "");
        }
      });

    fetch("/api/resumes")
      .then((r) => (r.ok ? r.json() : { resumes: [] }))
      .then((d) => setResumes(d.resumes || []));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          target_role: targetRole,
          experience_level: experienceLevel,
          location,
          linkedin_url: linkedinUrl,
          github_url: githubUrl,
          portfolio_url: portfolioUrl,
          bio,
        }),
      });
      setMessage(res.ok ? "Profile updated successfully." : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteResume(id: string) {
    const res = await fetch(`/api/resumes?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setResumes((prev) => prev.filter((r) => r.id !== id));
    }
  }

  return (
    <AppShell
      title="Profile & Settings"
      subtitle="Manage your target role, career profile, and saved resume files."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7"
        >
          <h2 className="text-base font-semibold text-slate-900">Personal &amp; Career Details</h2>
          {message && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
              {message}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Full Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Target Job Role</label>
              <input
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="Software Engineer"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Experience Level</label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value as typeof experienceLevel)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="student">Student</option>
                <option value="fresher">Fresher (0–1 yr)</option>
                <option value="mid">Mid-Level (2–5 yrs)</option>
                <option value="senior">Senior (5+ yrs)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Location</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, Country"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">LinkedIn URL</label>
              <input
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">GitHub URL</label>
              <input
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Portfolio URL</label>
              <input
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Career Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-3 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Profile
          </button>
        </form>

        {/* Saved Resumes & Privacy Controls */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">Saved Resumes &amp; Data Privacy</h2>
          <p className="text-xs text-slate-500">
            Your uploaded resumes are private to your account and never used for model training. You can delete any file permanently below.
          </p>
          {resumes.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">No saved resumes yet.</p>
          ) : (
            <div className="space-y-2.5">
              {resumes.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">{r.file_name}</p>
                    <p className="text-[11px] text-slate-500">
                      {r.file_type.toUpperCase()} • {(r.file_size / 1024).toFixed(1)} KB •{" "}
                      {new Date(r.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteResume(r.id)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                    title="Delete resume permanently"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
