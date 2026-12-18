import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const createContributionSchema = z.object({
  contribution_type: z.enum([
    "code",
    "design",
    "marketing",
    "research",
    "operations",
    "milestone",
    "mentorship",
  ]),
  title: z.string().min(3).max(160),
  description: z.string().max(1000).optional(),
  evidence_url: z.string().max(300).optional(),
  skill_demonstrated: z.string().max(80).optional(),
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
  const parsed = createContributionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid contribution payload" }, { status: 400 });
  }

  const { skill_demonstrated, ...fields } = parsed.data;
  const { data: contribution, error } = await supabase
    .from("contributions")
    .insert({
      project_id: id,
      user_id: user.id,
      points: 15,
      ...fields,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 403 });

  // Update Individual DNA metrics & optionally add project_demonstrated skill evidence
  const { data: metrics } = await supabase
    .from("individual_dna_metrics")
    .select("contribution_points, tasks_completed")
    .eq("user_id", user.id)
    .single();

  if (metrics) {
    await supabase
      .from("individual_dna_metrics")
      .update({
        contribution_points: (metrics.contribution_points || 0) + 15,
        tasks_completed: (metrics.tasks_completed || 0) + 1,
      })
      .eq("user_id", user.id);
  }

  if (skill_demonstrated?.trim()) {
    const category =
      parsed.data.contribution_type === "design"
        ? "creative"
        : parsed.data.contribution_type === "marketing" || parsed.data.contribution_type === "operations"
          ? "business"
          : "technical";

    await supabase.from("individual_dna_skills").upsert(
      {
        user_id: user.id,
        skill_name: skill_demonstrated.trim(),
        category,
        tier: "project_demonstrated",
        proficiency_score: 75,
        evidence_summary: `Demonstrated via project contribution: ${parsed.data.title}`,
        evidence_url: parsed.data.evidence_url || null,
        verified_at: new Date().toISOString(),
        is_public: true,
      },
      { onConflict: "user_id,skill_name,tier" }
    );
  }

  return NextResponse.json({ contribution }, { status: 201 });
}
