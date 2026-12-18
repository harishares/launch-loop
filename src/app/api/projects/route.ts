import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";
import { TWELVE_STARTUP_STAGES } from "@/lib/constants/journey";

const createProjectSchema = z.object({
  title: z.string().min(2).max(140),
  tagline: z.string().max(240).optional(),
  problem_statement: z.string().min(10).max(3000),
  proposed_solution: z.string().min(10).max(3000),
  industry: z.string().min(2).max(80).default("Technology"),
  stage: z
    .enum(["idea", "validation", "mvp", "prototype", "launched", "growth", "pre-seed", "seed"])
    .default("idea"),
  business_model: z.string().max(1000).optional(),
  target_audience: z.string().max(1000).optional(),
  tech_stack: z.array(z.string().max(60)).max(25).default([]),
  required_skills: z.array(z.string().max(60)).max(25).default([]),
  objectives: z.array(z.string().max(200)).max(15).default([]),
  challenges: z.array(z.string().max(200)).max(15).default([]),
  location: z.string().max(120).optional(),
  remote_friendly: z.boolean().default(true),
  visibility: z.enum(["public", "ecosystem", "private"]).default("ecosystem"),
  funding_goal: z.string().max(80).optional(),
  seed_journey_milestones: z.boolean().default(true),
});

export async function GET(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const mineOnly = searchParams.get("mine") === "true";

  let query = supabase
    .from("projects")
    .select("*, project_positions(*)")
    .order("updated_at", { ascending: false });

  if (mineOnly) {
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    query = query.eq("owner_id", user.id);
  } else {
    query = query.in("visibility", user ? ["public", "ecosystem"] : ["public"]);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ projects: data || [] });
}

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid project payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { seed_journey_milestones, ...projectFields } = parsed.data;

  const { data: project, error } = await supabase
    .from("projects")
    .insert({
      owner_id: user.id,
      ...projectFields,
      trust_score: 25,
      readiness_score: 20,
    })
    .select("*")
    .single();

  if (error || !project) {
    return NextResponse.json({ error: error?.message || "Failed to create project" }, { status: 400 });
  }

  if (seed_journey_milestones) {
    const milestoneRows = TWELVE_STARTUP_STAGES.map((stage) => ({
      project_id: project.id,
      stage_number: stage.stageNumber,
      title: stage.title,
      description: stage.description,
      checklist: stage.checklist,
      status: stage.stageNumber === 1 ? "in_progress" : "not_started",
    }));
    await supabase.from("project_milestones").insert(milestoneRows);
  }

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: "project_created",
    entity_type: "project",
    entity_id: project.id,
  });

  return NextResponse.json({ project }, { status: 201 });
}
