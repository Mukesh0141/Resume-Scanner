import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM resumes WHERE id = ? AND user_id = ?")
    .get(id, user.id) as Record<string, unknown> | undefined;

  if (!row) return NextResponse.json({ error: "Resume not found" }, { status: 404 });

  return NextResponse.json({
    resume: {
      ...row,
      parsed_json: JSON.parse(row.parsed_json as string),
      builder_json: row.builder_json ? JSON.parse(row.builder_json as string) : null,
    },
  });
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const db = getDb();
  const now = new Date().toISOString();

  const existing = db
    .prepare("SELECT id FROM resumes WHERE id = ? AND user_id = ?")
    .get(id, user.id);
  if (!existing) return NextResponse.json({ error: "Resume not found" }, { status: 404 });

  db.prepare("UPDATE resumes SET builder_json = ?, title = COALESCE(?, title), updated_at = ? WHERE id = ? AND user_id = ?").run(
    JSON.stringify(body.builder_json),
    body.title || null,
    now,
    id,
    user.id
  );

  return NextResponse.json({ ok: true, updated_at: now });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const db = getDb();
  const res = db.prepare("DELETE FROM resumes WHERE id = ? AND user_id = ?").run(id, user.id);
  if (res.changes === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
