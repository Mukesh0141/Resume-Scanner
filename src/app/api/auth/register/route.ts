import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  checkRateLimit,
  createId,
  hashPassword,
  setAccountBackupCookie,
  setSessionCookie,
  supabaseFetch,
} from "@/lib/auth";

const RegisterSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().email("Valid email is required").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  targetRole: z.string().max(100).optional(),
  experienceLevel: z.enum(["student", "fresher", "mid", "senior"]).optional(),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`register:${ip}`, 15, 60_000)) {
    return NextResponse.json({ error: "Too many registration attempts. Try again shortly." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }

    const { name, email, password, targetRole = "", experienceLevel = "fresher" } = parsed.data;
    const db = getDb();

    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const userId = createId("usr");
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    db.prepare(
      "INSERT INTO users (id, email, name, password_hash, auth_provider, created_at) VALUES (?, ?, ?, ?, 'email', ?)"
    ).run(userId, email, name.trim(), passwordHash, now);

    db.prepare(
      "INSERT INTO user_profiles (user_id, target_role, experience_level, updated_at) VALUES (?, ?, ?, ?)"
    ).run(userId, targetRole.trim(), experienceLevel, now);

    // Sync to Supabase PostgreSQL if configured
    await supabaseFetch("users", {
      method: "POST",
      prefer: "resolution=merge-duplicates",
      body: { id: userId, email, name: name.trim(), password_hash: passwordHash, auth_provider: "email", created_at: now },
    });
    await supabaseFetch("user_profiles", {
      method: "POST",
      prefer: "resolution=merge-duplicates",
      body: { user_id: userId, target_role: targetRole.trim(), experience_level: experienceLevel, updated_at: now },
    });

    await setSessionCookie(userId, email, name.trim(), "email");
    await setAccountBackupCookie({
      id: userId,
      email,
      name: name.trim(),
      password_hash: passwordHash,
    });

    return NextResponse.json({
      user: { id: userId, email, name: name.trim(), auth_provider: "email", created_at: now },
    });
  } catch {
    return NextResponse.json({ error: "Failed to register account." }, { status: 500 });
  }
}
