import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  checkRateLimit,
  getAccountBackupFromCookie,
  setAccountBackupCookie,
  setSessionCookie,
  supabaseFetch,
  verifyPassword,
} from "@/lib/auth";

const LoginSchema = z.object({
  email: z.string().email("Valid email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`login:${ip}`, 25, 60_000)) {
    return NextResponse.json({ error: "Too many login attempts. Please wait a minute." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid credentials" }, { status: 400 });
    }

    const { email, password } = parsed.data;
    const db = getDb();
    let user = db
      .prepare("SELECT id, email, name, password_hash, auth_provider, created_at FROM users WHERE email = ?")
      .get(email) as
      | { id: string; email: string; name: string; password_hash: string; auth_provider: string; created_at: string }
      | undefined;

    if (!user) {
      // 1. Check Supabase PostgreSQL if configured
      const sbUsers = await supabaseFetch<
        Array<{ id: string; email: string; name: string; password_hash: string; auth_provider: string; created_at: string }>
      >("users", { query: `?email=eq.${encodeURIComponent(email)}&limit=1` });

      if (sbUsers && sbUsers[0]) {
        const sbUser = sbUsers[0];
        db.prepare(
          "INSERT OR IGNORE INTO users (id, email, name, password_hash, auth_provider, created_at) VALUES (?, ?, ?, ?, ?, ?)"
        ).run(sbUser.id, sbUser.email, sbUser.name, sbUser.password_hash, sbUser.auth_provider || "email", sbUser.created_at);
        user = sbUser;
      }
    }

    if (!user) {
      // 2. Fallback to signed multi-account cookie for ephemeral serverless containers
      const backup = await getAccountBackupFromCookie(email);
      if (backup) {
        const now = new Date().toISOString();
        db.prepare(
          "INSERT OR IGNORE INTO users (id, email, name, password_hash, auth_provider, created_at) VALUES (?, ?, ?, ?, 'email', ?)"
        ).run(backup.id, backup.email, backup.name, backup.password_hash, now);
        db.prepare(
          "INSERT OR IGNORE INTO user_profiles (user_id, target_role, experience_level, updated_at) VALUES (?, '', 'fresher', ?)"
        ).run(backup.id, now);
        user = {
          id: backup.id,
          email: backup.email,
          name: backup.name,
          password_hash: backup.password_hash,
          auth_provider: "email",
          created_at: now,
        };
      }
    }

    if (!user || !user.password_hash || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await setSessionCookie(user.id, user.email, user.name, user.auth_provider);
    await setAccountBackupCookie({
      id: user.id,
      email: user.email,
      name: user.name,
      password_hash: user.password_hash,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        auth_provider: user.auth_provider,
        created_at: user.created_at,
      },
    });
  } catch {
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
