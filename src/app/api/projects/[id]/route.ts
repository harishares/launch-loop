import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const updateProjectSchema = z.object({
  title: z.string().min(2).max(140).optional(),
  tagline: z.string().max(240).optional(),
  problem_statement: z.string().min(5).max(3000).optional(),
  proposed_solution: z.string().min(5).max(3000).optional(),
  industry: z.string().max(80).optional(),
  stage: z
    .enum(["idea", "validation", "mvp", "prototype", "launched", "growth", "pre-seed", "seed"])
    .optional(),
  business_model: z.string().max(1000).optional(),
  target_audience: z.string().max(1000).optional(),
  tech_stack: z.array(z.string().max(60)).optional(),
  required_skills: z.array(z.string().max(60)).optional(),
  objectives: z.array(z.string().max(200)).optional(),
  challenges: z.array(z.string().max(200)).optional(),
  location: z.string().max(120).optional(),
  remote_friendly: z.boolean().optional(),
  visibility: z.enum(["public", "ecosystem", "private"]).optional(),
  funding_goal: z.string().max(80).optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { data: project, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const [positions, members, milestones, tasks, contributions, applications, files] =
    await Promise.all([
      supabase.from("project_positions").select("*").eq("project_id", id).order("created_at"),
      supabase
        .from("project_members")
        .select("*, profiles(id, full_name, headline, primary_role, avatar_url)")
        .eq("project_id", id),
      supabase.from("project_milestones").select("*").eq("project_id", id).order("stage_number"),
      supabase
        .from("project_tasks")
        .select("*")
        .eq("project_id", id)
        .order("created_at", { ascending: false }),
      supabase
        .from("contributions")
        .select("*, profiles(full_name)")
        .eq("project_id", id)
        .order("created_at", { ascending: false }),
      user && project.owner_id === user.id
        ? supabase
            .from("project_applications")
            .select("*, profiles(id, full_name, headline, primary_role)")
            .eq("project_id", id)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      supabase.from("project_files").select("*").eq("project_id", id).order("created_at", { ascending: false }),
    ]);

  return NextResponse.json({
    project,
    positions: positions.data || [],
    members: members.data || [],
    milestones: milestones.data || [],
    tasks: tasks.data || [],
    contributions: contributions.data || [],
    applications: applications.data || [],
    files: files.data || [],
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = updateProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid project update" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("projects")
    .update(parsed.data)
    .eq("id", id)
    .eq("owner_id", user.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ project: data });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("id", id)
    .eq("owner_id", user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ deleted: true });
}
