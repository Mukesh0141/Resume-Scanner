import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  const db = getDb();
  const profile = db.prepare("SELECT * FROM user_profiles WHERE user_id = ?").get(user.id);
  return NextResponse.json({ user, profile });
}
