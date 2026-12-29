import { DatabaseSync } from "node:sqlite";
import fs from "fs";
import path from "path";

const DATA_DIR = process.env.VERCEL ? "/tmp" : path.join(process.cwd(), "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, "careerpulse.db");

declare global {
  // eslint-disable-next-line no-var
  var __careerpulseDb: DatabaseSync | undefined;
}

function initDb(): DatabaseSync {
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      auth_provider TEXT DEFAULT 'email',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_profiles (
      user_id TEXT PRIMARY KEY,
      target_role TEXT DEFAULT '',
      experience_level TEXT DEFAULT 'fresher',
      location TEXT DEFAULT '',
      linkedin_url TEXT DEFAULT '',
      github_url TEXT DEFAULT '',
      portfolio_url TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS resumes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      raw_text TEXT NOT NULL,
      parsed_json TEXT NOT NULL,
      builder_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS job_descriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      target_role TEXT NOT NULL,
      company TEXT DEFAULT '',
      source_url TEXT DEFAULT '',
      raw_text TEXT NOT NULL,
      extracted_keywords TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS resume_scans (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      resume_id TEXT NOT NULL,
      job_description_id TEXT,
      target_role TEXT NOT NULL,
      career_readiness_score INTEGER NOT NULL,
      readiness_breakdown TEXT NOT NULL,
      quality_report TEXT NOT NULL,
      job_match_report TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE,
      FOREIGN KEY (job_description_id) REFERENCES job_descriptions(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS ats_scores (
      id TEXT PRIMARY KEY,
      scan_id TEXT UNIQUE NOT NULL,
      overall_score INTEGER NOT NULL,
      keywords_score INTEGER NOT NULL,
      experience_score INTEGER NOT NULL,
      formatting_score INTEGER NOT NULL,
      relevance_score INTEGER NOT NULL,
      education_score INTEGER NOT NULL,
      grammar_score INTEGER NOT NULL,
      strengths TEXT NOT NULL,
      weaknesses TEXT NOT NULL,
      missing_keywords TEXT NOT NULL,
      critical_issues TEXT NOT NULL,
      recommendations TEXT NOT NULL,
      disclaimer TEXT NOT NULL,
      FOREIGN KEY (scan_id) REFERENCES resume_scans(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS skill_gaps (
      id TEXT PRIMARY KEY,
      scan_id TEXT NOT NULL,
      skill_name TEXT NOT NULL,
      category TEXT NOT NULL,
      priority TEXT NOT NULL,
      status TEXT DEFAULT 'missing',
      recommended_resource TEXT DEFAULT '',
      FOREIGN KEY (scan_id) REFERENCES resume_scans(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS resume_suggestions (
      id TEXT PRIMARY KEY,
      scan_id TEXT NOT NULL,
      resume_id TEXT NOT NULL,
      section TEXT NOT NULL,
      issue_type TEXT NOT NULL,
      original_text TEXT NOT NULL,
      suggested_text TEXT NOT NULL,
      rationale TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      created_at TEXT NOT NULL,
      FOREIGN KEY (scan_id) REFERENCES resume_scans(id) ON DELETE CASCADE,
      FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS career_roadmaps (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      scan_id TEXT,
      target_role TEXT NOT NULL,
      duration_days INTEGER NOT NULL,
      summary TEXT NOT NULL,
      phases_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (scan_id) REFERENCES resume_scans(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS roadmap_tasks (
      id TEXT PRIMARY KEY,
      roadmap_id TEXT NOT NULL,
      phase_number INTEGER NOT NULL,
      phase_title TEXT NOT NULL,
      week_number INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      resource_title TEXT DEFAULT '',
      resource_url TEXT DEFAULT '',
      milestone TEXT DEFAULT '',
      completed INTEGER DEFAULT 0,
      completed_at TEXT,
      FOREIGN KEY (roadmap_id) REFERENCES career_roadmaps(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS interview_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      resume_id TEXT,
      target_role TEXT NOT NULL,
      mode TEXT DEFAULT 'practice',
      overall_score INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (resume_id) REFERENCES resumes(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS interview_questions (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      category TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      question TEXT NOT NULL,
      sample_answer TEXT NOT NULL,
      evaluation_criteria TEXT NOT NULL,
      user_answer TEXT DEFAULT '',
      ai_feedback TEXT DEFAULT '',
      score INTEGER DEFAULT 0,
      FOREIGN KEY (session_id) REFERENCES interview_sessions(id) ON DELETE CASCADE
    );
  `);

  return db;
}

export function getDb(): DatabaseSync {
  if (!global.__careerpulseDb) {
    global.__careerpulseDb = initDb();
  }
  return global.__careerpulseDb;
}
