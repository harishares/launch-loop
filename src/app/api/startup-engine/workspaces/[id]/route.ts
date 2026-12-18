import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: workspace, error } = await supabase
    .from("startup_workspaces")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const [
    analysesRes,
    convosRes,
    researchRes,
    competitorsRes,
    financialRes,
    validationRes,
    roadmapRes,
    reportsRes,
  ] = await Promise.all([
    supabase
      .from("ai_analyses")
      .select("*")
      .eq("workspace_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("ai_conversations")
      .select("*, ai_messages(*)")
      .eq("workspace_id", id)
      .eq("user_id", user.id),
    supabase
      .from("market_research_records")
      .select("*")
      .eq("workspace_id", id)
      .order("created_at", { ascending: false })
      .limit(1),
    supabase.from("competitors").select("*").eq("workspace_id", id).order("created_at"),
    supabase
      .from("financial_models")
      .select("*")
      .eq("workspace_id", id)
      .order("updated_at", { ascending: false })
      .limit(1),
    supabase
      .from("validation_experiments")
      .select("*")
      .eq("workspace_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("mvp_roadmap_items")
      .select("*")
      .eq("workspace_id", id)
      .order("created_at"),
    supabase
      .from("startup_reports")
      .select("*")
      .eq("workspace_id", id)
      .order("created_at", { ascending: false }),
  ]);

  return NextResponse.json({
    workspace,
    analyses: analysesRes.data || [],
    conversations: convosRes.data || [],
    marketResearch: researchRes.data?.[0] || null,
    competitors: competitorsRes.data || [],
    financialModel: financialRes.data?.[0] || null,
    validationExperiments: validationRes.data || [],
    roadmapItems: roadmapRes.data || [],
    reports: reportsRes.data || [],
  });
}
