import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

const ProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  target_role: z.string().max(120).optional(),
  experience_level: z.enum(["student", "fresher", "mid", "senior"]).optional(),
  location: z.string().max(120).optional(),
  linkedin_url: z.string().max(250).optional(),
  github_url: z.string().max(250).optional(),
  portfolio_url: z.string().max(250).optional(),
  bio: z.string().max(600).optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const profile = db.prepare("SELECT * FROM user_profiles WHERE user_id = ?").get(user.id);
  return NextResponse.json({ user, profile });
}

export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = ProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid profile data" }, { status: 400 });
    }

    const db = getDb();
    const now = new Date().toISOString();
    if (parsed.data.name) {
      db.prepare("UPDATE users SET name = ? WHERE id = ?").run(parsed.data.name.trim(), user.id);
    }

    db.prepare(`
      INSERT INTO user_profiles (user_id, target_role, experience_level, location, linkedin_url, github_url, portfolio_url, bio, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        target_role = COALESCE(excluded.target_role, user_profiles.target_role),
        experience_level = COALESCE(excluded.experience_level, user_profiles.experience_level),
        location = COALESCE(excluded.location, user_profiles.location),
        linkedin_url = COALESCE(excluded.linkedin_url, user_profiles.linkedin_url),
        github_url = COALESCE(excluded.github_url, user_profiles.github_url),
        portfolio_url = COALESCE(excluded.portfolio_url, user_profiles.portfolio_url),
        bio = COALESCE(excluded.bio, user_profiles.bio),
        updated_at = excluded.updated_at
    `).run(
      user.id,
      parsed.data.target_role ?? "",
      parsed.data.experience_level ?? "fresher",
      parsed.data.location ?? "",
      parsed.data.linkedin_url ?? "",
      parsed.data.github_url ?? "",
      parsed.data.portfolio_url ?? "",
      parsed.data.bio ?? "",
      now
    );

    const updatedProfile = db.prepare("SELECT * FROM user_profiles WHERE user_id = ?").get(user.id);
    const updatedUser = db
      .prepare("SELECT id, email, name, auth_provider, created_at FROM users WHERE id = ?")
      .get(user.id);

    return NextResponse.json({ user: updatedUser, profile: updatedProfile });
  } catch {
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
