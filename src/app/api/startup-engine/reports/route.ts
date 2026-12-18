import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const createReportSchema = z.object({
  workspace_id: z.string().uuid(),
  title: z.string().min(2).max(160).optional(),
  is_public_to_investors: z.boolean().default(false),
});

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createReportSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const wid = parsed.data.workspace_id;
  const { data: workspace } = await supabase
    .from("startup_workspaces")
    .select("*")
    .eq("id", wid)
    .eq("owner_id", user.id)
    .single();

  if (!workspace) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });

  const [analyses, research, competitors, financial, validation, roadmap] = await Promise.all([
    supabase.from("ai_analyses").select("*").eq("workspace_id", wid).order("created_at", { ascending: false }),
    supabase.from("market_research_records").select("*").eq("workspace_id", wid).order("created_at", { ascending: false }).limit(1),
    supabase.from("competitors").select("*").eq("workspace_id", wid),
    supabase.from("financial_models").select("*").eq("workspace_id", wid).order("updated_at", { ascending: false }).limit(1),
    supabase.from("validation_experiments").select("*").eq("workspace_id", wid),
    supabase.from("mvp_roadmap_items").select("*").eq("workspace_id", wid),
  ]);

  const payload = {
    generated_at: new Date().toISOString(),
    advisory_disclaimer:
      "AI-generated assessments are advisory. External sources (if any) are separated from user assumptions.",
    workspace,
    analyses: analyses.data || [],
    market_research: research.data?.[0] || null,
    competitors: competitors.data || [],
    financial_model: financial.data?.[0] || null,
    validation_experiments: validation.data || [],
    mvp_roadmap: roadmap.data || [],
  };

  const { data: report, error } = await supabase
    .from("startup_reports")
    .insert({
      workspace_id: wid,
      user_id: user.id,
      title: parsed.data.title || `${workspace.name} — Startup Dossier`,
      report_payload: payload,
      is_public_to_investors: parsed.data.is_public_to_investors,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ report }, { status: 201 });
}
