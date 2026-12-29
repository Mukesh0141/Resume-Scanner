import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const rows = db
    .prepare(
      "SELECT id, user_id, title, file_name, file_type, file_size, parsed_json, builder_json, created_at, updated_at FROM resumes WHERE user_id = ? ORDER BY updated_at DESC"
    )
    .all(user.id) as Array<Record<string, unknown>>;

  const resumes = rows.map((r) => ({
    ...r,
    parsed_json: JSON.parse(r.parsed_json as string),
    builder_json: r.builder_json ? JSON.parse(r.builder_json as string) : null,
  }));

  return NextResponse.json({ resumes });
}

export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Resume ID required" }, { status: 400 });

  const db = getDb();
  const result = db.prepare("DELETE FROM resumes WHERE id = ? AND user_id = ?").run(id, user.id);
  if (result.changes === 0) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
