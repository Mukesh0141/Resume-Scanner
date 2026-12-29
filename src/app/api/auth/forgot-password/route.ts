import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { checkRateLimit, hashPassword } from "@/lib/auth";

const ResetSchema = z.object({
  email: z.string().email().toLowerCase(),
  newPassword: z.string().min(6, "Password must be at least 6 characters").optional(),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`forgot:${ip}`, 10, 60_000)) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = ResetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
    }

    const db = getDb();
    const user = db.prepare("SELECT id FROM users WHERE email = ?").get(parsed.data.email) as { id: string } | undefined;

    if (parsed.data.newPassword && user) {
      const hash = hashPassword(parsed.data.newPassword);
      db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hash, user.id);
      return NextResponse.json({
        message: "Password updated successfully. You can now sign in with your new password.",
      });
    }

    return NextResponse.json({
      message: "If an account exists for that email, password reset instructions have been processed.",
      accountFound: Boolean(user),
    });
  } catch {
    return NextResponse.json({ error: "Unable to process password reset." }, { status: 500 });
  }
}
