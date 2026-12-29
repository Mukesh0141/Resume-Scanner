import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { BuilderResume } from "@/types";

const ActionSchema = z.object({
  status: z.enum(["accepted", "rejected", "pending"]),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const db = getDb();
  const suggestion = db
    .prepare(
      `SELECT rs.* FROM resume_suggestions rs
       JOIN resumes r ON r.id = rs.resume_id
       WHERE rs.id = ? AND r.user_id = ?`
    )
    .get(id, user.id) as
    | {
        id: string;
        resume_id: string;
        section: string;
        original_text: string;
        suggested_text: string;
      }
    | undefined;

  if (!suggestion) {
    return NextResponse.json({ error: "Suggestion not found" }, { status: 404 });
  }

  db.prepare("UPDATE resume_suggestions SET status = ? WHERE id = ?").run(parsed.data.status, id);

  // If accepted, apply into builder_json on the resume
  if (parsed.data.status === "accepted") {
    const resumeRow = db
      .prepare("SELECT builder_json, parsed_json FROM resumes WHERE id = ? AND user_id = ?")
      .get(suggestion.resume_id, user.id) as { builder_json: string | null; parsed_json: string } | undefined;

    if (resumeRow) {
      const builder: BuilderResume = resumeRow.builder_json
        ? JSON.parse(resumeRow.builder_json)
        : {
            ...JSON.parse(resumeRow.parsed_json),
            template: "modern",
            accentColor: "#2563EB",
            fontFamily: "sans",
            fontSize: "md",
            lineSpacing: "normal",
            sectionOrder: [
              "summary",
              "skills",
              "experience",
              "internships",
              "projects",
              "education",
              "certifications",
              "achievements",
            ],
          };

      if (suggestion.section.toLowerCase().includes("summary")) {
        builder.summary = suggestion.suggested_text;
      } else {
        for (const exp of builder.experience) {
          exp.bullets = exp.bullets.map((b) =>
            b === suggestion.original_text ? suggestion.suggested_text : b
          );
        }
        for (const intern of builder.internships) {
          intern.bullets = intern.bullets.map((b) =>
            b === suggestion.original_text ? suggestion.suggested_text : b
          );
        }
        for (const proj of builder.projects) {
          proj.bullets = proj.bullets.map((b) =>
            b === suggestion.original_text ? suggestion.suggested_text : b
          );
        }
      }

      db.prepare("UPDATE resumes SET builder_json = ?, updated_at = ? WHERE id = ?").run(
        JSON.stringify(builder),
        new Date().toISOString(),
        suggestion.resume_id
      );
    }
  }

  return NextResponse.json({ ok: true, status: parsed.data.status });
}
