-- Supabase PostgreSQL Schema for CareerPulse AI Resume Scanner & Career Coach
-- Run this in Supabase SQL Editor for production PostgreSQL deployment.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  auth_provider TEXT DEFAULT 'email',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  target_role TEXT DEFAULT '',
  experience_level TEXT DEFAULT 'fresher',
  location TEXT DEFAULT '',
  linkedin_url TEXT DEFAULT '',
  github_url TEXT DEFAULT '',
  portfolio_url TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resumes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  raw_text TEXT NOT NULL,
  parsed_json JSONB NOT NULL,
  builder_json JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_descriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_role TEXT NOT NULL,
  company TEXT DEFAULT '',
  source_url TEXT DEFAULT '',
  raw_text TEXT NOT NULL,
  extracted_keywords JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resume_scans (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resume_id TEXT NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
  job_description_id TEXT REFERENCES job_descriptions(id) ON DELETE SET NULL,
  target_role TEXT NOT NULL,
  career_readiness_score INTEGER NOT NULL,
  readiness_breakdown JSONB NOT NULL,
  quality_report JSONB NOT NULL,
  job_match_report JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ats_scores (
  id TEXT PRIMARY KEY,
  scan_id TEXT UNIQUE NOT NULL REFERENCES resume_scans(id) ON DELETE CASCADE,
  overall_score INTEGER NOT NULL,
  keywords_score INTEGER NOT NULL,
  experience_score INTEGER NOT NULL,
  formatting_score INTEGER NOT NULL,
  relevance_score INTEGER NOT NULL,
  education_score INTEGER NOT NULL,
  grammar_score INTEGER NOT NULL,
  strengths JSONB NOT NULL,
  weaknesses JSONB NOT NULL,
  missing_keywords JSONB NOT NULL,
  critical_issues JSONB NOT NULL,
  recommendations JSONB NOT NULL,
  disclaimer TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS skill_gaps (
  id TEXT PRIMARY KEY,
  scan_id TEXT NOT NULL REFERENCES resume_scans(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL,
  status TEXT DEFAULT 'missing',
  recommended_resource TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS resume_suggestions (
  id TEXT PRIMARY KEY,
  scan_id TEXT NOT NULL REFERENCES resume_scans(id) ON DELETE CASCADE,
  resume_id TEXT NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
  section TEXT NOT NULL,
  issue_type TEXT NOT NULL,
  original_text TEXT NOT NULL,
  suggested_text TEXT NOT NULL,
  rationale TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS career_roadmaps (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scan_id TEXT REFERENCES resume_scans(id) ON DELETE SET NULL,
  target_role TEXT NOT NULL,
  duration_days INTEGER NOT NULL,
  summary TEXT NOT NULL,
  phases_json JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roadmap_tasks (
  id TEXT PRIMARY KEY,
  roadmap_id TEXT NOT NULL REFERENCES career_roadmaps(id) ON DELETE CASCADE,
  phase_number INTEGER NOT NULL,
  phase_title TEXT NOT NULL,
  week_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  resource_title TEXT DEFAULT '',
  resource_url TEXT DEFAULT '',
  milestone TEXT DEFAULT '',
  completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS interview_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resume_id TEXT REFERENCES resumes(id) ON DELETE SET NULL,
  target_role TEXT NOT NULL,
  mode TEXT DEFAULT 'practice',
  overall_score INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS interview_questions (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  question TEXT NOT NULL,
  sample_answer TEXT NOT NULL,
  evaluation_criteria JSONB NOT NULL,
  user_answer TEXT DEFAULT '',
  ai_feedback TEXT DEFAULT '',
  score INTEGER DEFAULT 0
);
