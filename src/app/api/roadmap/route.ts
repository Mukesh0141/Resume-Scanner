import { NextResponse } from "next/server";
import { z } from "zod";
import { createId, getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { generateCareerRoadmap } from "@/lib/ai/roadmapGenerator";
import { analyzeJobMatch } from "@/lib/ai/jobMatcher";
import type { JobMatchReport, ParsedResume } from "@/types";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const roadmaps = db
    .prepare("SELECT * FROM career_roadmaps WHERE user_id = ? ORDER BY created_at DESC")
    .all(user.id) as Array<Record<string, unknown>>;

  const enriched = roadmaps.map((rm) => {
    const tasks = db
      .prepare("SELECT * FROM roadmap_tasks WHERE roadmap_id = ? ORDER BY phase_number ASC, week_number ASC")
      .all(rm.id as string) as Array<Record<string, unknown>>;

    return {
      ...rm,
      phases_json: JSON.parse(rm.phases_json as string),
      tasks: tasks.map((t) => ({ ...t, completed: Boolean(t.completed) })),
    };
  });

  return NextResponse.json({ roadmap: enriched[0] || null, roadmaps: enriched });
}

const CreateRoadmapSchema = z.object({
  durationDays: z.union([z.literal(30), z.literal(60), z.literal(90)]).default(60),
  targetRole: z.string().min(2).max(120).optional(),
  scanId: z.string().optional(),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsedBody = CreateRoadmapSchema.safeParse(body);
    if (!parsedBody.success) {
      return NextResponse.json({ error: "Invalid roadmap parameters" }, { status: 400 });
    }

    const db = getDb();
    const latestScan = (parsedBody.data.scanId
      ? db.prepare("SELECT * FROM resume_scans WHERE id = ? AND user_id = ?").get(parsedBody.data.scanId, user.id)
      : db.prepare("SELECT * FROM resume_scans WHERE user_id = ? ORDER BY created_at DESC LIMIT 1").get(user.id)) as
      | Record<string, unknown>
      | undefined;

    const latestResume = db
      .prepare("SELECT * FROM resumes WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1")
      .get(user.id) as Record<string, unknown> | undefined;

    const profile = db
      .prepare("SELECT * FROM user_profiles WHERE user_id = ?")
      .get(user.id) as { target_role?: string } | undefined;

    const targetRole =
      parsedBody.data.targetRole ||
      (latestScan?.target_role as string) ||
      profile?.target_role ||
      "Full Stack Software Engineer";

    const parsedResume: ParsedResume = latestResume
      ? JSON.parse(latestResume.parsed_json as string)
      : {
          name: user.name,
          email: user.email,
          phone: "",
          location: "",
          linkedin: "",
          github: "",
          portfolio: "",
          summary: "",
          skills: [],
          experience: [],
          internships: [],
          projects: [],
          education: [],
          certifications: [],
          achievements: [],
          sectionsFound: [],
          wordCount: 0,
          estimatedPages: 1,
        };

    const jobMatch: JobMatchReport = latestScan
      ? JSON.parse(latestScan.job_match_report as string)
      : analyzeJobMatch((latestResume?.raw_text as string) || "", parsedResume, targetRole, "");

    const plan = await generateCareerRoadmap(
      parsedResume,
      targetRole,
      jobMatch,
      parsedBody.data.durationDays
    );

    const roadmapId = createId("rm");
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO career_roadmaps (id, user_id, scan_id, target_role, duration_days, summary, phases_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      roadmapId,
      user.id,
      (latestScan?.id as string) || null,
      targetRole,
      parsedBody.data.durationDays,
      plan.summary,
      JSON.stringify(plan.phases),
      now
    );

    const insertTask = db.prepare(
      `INSERT INTO roadmap_tasks (id, roadmap_id, phase_number, phase_title, week_number, title, description, resource_title, resource_url, milestone, completed, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL)`
    );

    const savedTasks = plan.tasks.map((t) => {
      const tid = createId("task");
      insertTask.run(
        tid,
        roadmapId,
        t.phase_number,
        t.phase_title,
        t.week_number,
        t.title,
        t.description,
        t.resource_title,
        t.resource_url,
        t.milestone
      );
      return { id: tid, roadmap_id: roadmapId, ...t, completed: false, completed_at: null };
    });

    return NextResponse.json({
      roadmap: {
        id: roadmapId,
        user_id: user.id,
        scan_id: (latestScan?.id as string) || null,
        target_role: targetRole,
        duration_days: parsedBody.data.durationDays,
        summary: plan.summary,
        phases_json: plan.phases,
        created_at: now,
        tasks: savedTasks,
      },
    });
  } catch (err) {
    console.error("Roadmap error:", err);
    return NextResponse.json({ error: "Failed to generate roadmap." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json()) as { taskId: string; completed: boolean };
  if (!body.taskId) return NextResponse.json({ error: "taskId required" }, { status: 400 });

  const db = getDb();
  const task = db
    .prepare(
      `SELECT rt.id FROM roadmap_tasks rt
       JOIN career_roadmaps cr ON cr.id = rt.roadmap_id
       WHERE rt.id = ? AND cr.user_id = ?`
    )
    .get(body.taskId, user.id);

  if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  const completedAt = body.completed ? new Date().toISOString() : null;
  db.prepare("UPDATE roadmap_tasks SET completed = ?, completed_at = ? WHERE id = ?").run(
    body.completed ? 1 : 0,
    completedAt,
    body.taskId
  );

  return NextResponse.json({ ok: true, completed: body.completed, completed_at: completedAt });
}
