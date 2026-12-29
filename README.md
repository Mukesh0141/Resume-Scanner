# CareerPulse AI — Resume Scanner, ATS Optimizer & Career Coach

A production-quality AI-powered resume analysis, ATS optimization, resume builder, personalized 30/60/90-day career roadmap, and interview preparation platform built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS**, **Recharts**, and **SQLite / Supabase PostgreSQL**.

## Architecture & Modules

### 8 Modular AI & Analysis Engines (`src/lib/ai/`)
1. **Resume Parser (`resumeParser.ts`)** — Extracts contact details, summary, skills, work experience, internships, projects, education, certifications, and achievements from PDF (`pdf-parse`), DOCX (`mammoth`), and DOC (`fileExtractor.ts`).
2. **Resume Quality Analyzer (`qualityAnalyzer.ts`)** — Audits weak action verbs, passive phrasing, missing measurable achievements, spelling typos, repetition, sentence length, and ATS-unfriendly formatting.
3. **ATS Compatibility Analyzer (`atsAnalyzer.ts`)** — Computes an evidence-based 0–100 score across 6 weighted pillars: Keywords & Skills (25), Experience & Achievements (20), Formatting (20), Job Relevance (20), Education & Certifications (10), Grammar & Readability (5).
4. **Job Description Matcher (`jobMatcher.ts`)** — Compares the resume against pasted job descriptions and target roles to compute compatibility %, matching/missing skills, profile comparison, and recommended projects.
5. **Resume Improvement Engine (`improvementEngine.ts`)** — Generates factual, non-fabricated bullet and summary rewrites via Groq (`llama-3.3-70b-versatile` when `GROQ_API_KEY` is configured) or deterministic NLP fallback.
6. **Career Gap & Readiness Analyzer (`gapAnalyzer.ts`)** — Computes the transparent Career Readiness Score across resume quality, technical skills, projects, interview prep, and job match.
7. **Career Roadmap Generator (`roadmapGenerator.ts`)** — Builds a 6-phase 30/60/90-day roadmap (Foundation, Technical Skills, Practical Experience, Resume & Portfolio, Interview Preparation, Job Application Strategy) with persistent weekly tasks.
8. **Interview Preparation Engine (`interviewEngine.ts`)** — Generates technical, project, resume, coding, scenario, and HR questions and evaluates user answers against rubric criteria.

## Database
- Runs locally out-of-the-box with **SQLite** (`data/careerpulse.db`) across all 12 relational tables (`users`, `user_profiles`, `resumes`, `job_descriptions`, `resume_scans`, `ats_scores`, `skill_gaps`, `resume_suggestions`, `career_roadmaps`, `roadmap_tasks`, `interview_sessions`, `interview_questions`).
- Includes `supabase/schema.sql` for **Supabase PostgreSQL** deployment.

## Getting Started

```bash
cd resume-coach
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and optionally add `GROQ_API_KEY` for LLM-enhanced rewriting, roadmap, and interview evaluation.
