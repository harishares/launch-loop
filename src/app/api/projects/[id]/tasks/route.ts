import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const createTaskSchema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().max(1500).optional(),
  assignee_id: z.string().uuid().optional().nullable(),
  milestone_id: z.string().uuid().optional().nullable(),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  due_date: z.string().optional().nullable(),
});

const patchTaskSchema = z.object({
  task_id: z.string().uuid(),
  status: z.enum(["todo", "in_progress", "review", "done"]).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  assignee_id: z.string().uuid().nullable().optional(),
  title: z.string().min(2).max(160).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid task payload" }, { status: 400 });
  }

  const { data: task, error } = await supabase
    .from("project_tasks")
    .insert({
      project_id: id,
      created_by: user.id,
      ...parsed.data,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 403 });

  if (parsed.data.assignee_id && parsed.data.assignee_id !== user.id) {
    await supabase.from("notifications").insert({
      user_id: parsed.data.assignee_id,
      type: "task_assigned",
      title: `New task assigned: ${parsed.data.title}`,
      link_url: `/projects/${id}`,
    });
  }

  return NextResponse.json({ task }, { status: 201 });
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
  const parsed = patchTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid task update" }, { status: 400 });
  }

  const { task_id, ...updates } = parsed.data;
  const { data: task, error } = await supabase
    .from("project_tasks")
    .update(updates)
    .eq("id", task_id)
    .eq("project_id", id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 403 });
  return NextResponse.json({ task });
}
