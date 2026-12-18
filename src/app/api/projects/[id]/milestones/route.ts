import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const patchMilestoneSchema = z.object({
  milestone_id: z.string().uuid(),
  status: z
    .enum(["not_started", "in_progress", "at_risk", "submitted", "approved", "completed"])
    .optional(),
  checklist: z
    .array(z.object({ id: z.string(), label: z.string(), done: z.boolean() }))
    .optional(),
  mentor_notes: z.string().max(1000).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = patchMilestoneSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid milestone update" }, { status: 400 });
  }

  const { milestone_id, ...updates } = parsed.data;
  const { data: milestone, error } = await supabase
    .from("project_milestones")
    .update(updates)
    .eq("id", milestone_id)
    .eq("project_id", id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 403 });

  // Recompute project readiness_score from actual milestone checklist completion
  const { data: allMilestones } = await supabase
    .from("project_milestones")
    .select("checklist, status")
    .eq("project_id", id);

  if (allMilestones && allMilestones.length > 0) {
    let totalItems = 0;
    let doneItems = 0;
    for (const m of allMilestones) {
      const items = (m.checklist as { done: boolean }[]) || [];
      totalItems += items.length;
      doneItems += items.filter((i) => i.done).length;
    }
    const readiness = totalItems > 0 ? Math.max(15, Math.round((doneItems / totalItems) * 100)) : 20;
    await supabase.from("projects").update({ readiness_score: readiness }).eq("id", id);
  }

  return NextResponse.json({ milestone });
}
