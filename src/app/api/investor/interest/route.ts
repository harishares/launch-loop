import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const interestSchema = z.object({
  project_id: z.string().uuid(),
  pipeline_stage: z.enum(["screening", "diligence", "term_sheet", "closed", "passed"]).default("screening"),
  notes: z.string().max(1000).optional(),
});

export async function POST(request: Request) {
  const { supabase, user, profile } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user || !profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["investor", "admin"].includes(profile.primary_role)) {
    return NextResponse.json({ error: "Investor role required" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = interestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const { data, error } = await supabase
    .from("investor_interests")
    .upsert(
      {
        investor_id: user.id,
        project_id: parsed.data.project_id,
        pipeline_stage: parsed.data.pipeline_stage,
        notes: parsed.data.notes || null,
      },
      { onConflict: "investor_id,project_id" }
    )
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const { data: proj } = await supabase
    .from("projects")
    .select("owner_id, title")
    .eq("id", parsed.data.project_id)
    .single();

  if (proj) {
    await supabase.from("notifications").insert({
      user_id: proj.owner_id,
      type: "investor_interest",
      title: `Investor interest in ${proj.title}`,
      body: `An investor added your startup to ${parsed.data.pipeline_stage}.`,
      link_url: `/projects/${parsed.data.project_id}`,
    });
  }

  return NextResponse.json({ interest: data }, { status: 201 });
}
