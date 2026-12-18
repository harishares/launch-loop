import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const adminActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_role"),
    target_user_id: z.string().uuid(),
    primary_role: z.enum([
      "student",
      "founder",
      "developer",
      "designer",
      "marketer",
      "mentor",
      "investor",
      "admin",
    ]),
  }),
  z.object({
    action: z.literal("toggle_suspend"),
    target_user_id: z.string().uuid(),
    is_suspended: z.boolean(),
  }),
  z.object({
    action: z.literal("resolve_abuse_report"),
    report_id: z.string().uuid(),
    status: z.enum(["reviewed", "resolved", "dismissed"]),
  }),
]);

export async function GET() {
  const { supabase, user, profile } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user || !profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const isAdmin =
    profile.primary_role === "admin" || (profile.verified_roles || []).includes("admin");
  if (!isAdmin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const [usersRes, projectsRes, reportsRes, usageRes, capitalRes] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(50),
    supabase.from("projects").select("id, title, stage, industry, visibility, created_at").order("created_at", { ascending: false }).limit(50),
    supabase.from("abuse_reports").select("*").order("created_at", { ascending: false }).limit(50),
    supabase.from("ai_usage_logs").select("*").order("created_at", { ascending: false }).limit(50),
    supabase.from("capital_listings").select("*").order("updated_at", { ascending: false }).limit(50),
  ]);

  return NextResponse.json({
    users: usersRes.data || [],
    projects: projectsRes.data || [],
    abuseReports: reportsRes.data || [],
    aiUsageLogs: usageRes.data || [],
    capitalListings: capitalRes.data || [],
  });
}

export async function PATCH(request: Request) {
  const { supabase, user, profile } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user || !profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const isAdmin =
    profile.primary_role === "admin" || (profile.verified_roles || []).includes("admin");
  if (!isAdmin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const body = await request.json().catch(() => null);
  const parsed = adminActionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid admin action" }, { status: 400 });

  if (parsed.data.action === "update_role") {
    const { data, error } = await supabase
      .from("profiles")
      .update({
        primary_role: parsed.data.primary_role,
        verified_roles: [parsed.data.primary_role],
      })
      .eq("id", parsed.data.target_user_id)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ user: data });
  }

  if (parsed.data.action === "toggle_suspend") {
    const { data, error } = await supabase
      .from("profiles")
      .update({ is_suspended: parsed.data.is_suspended })
      .eq("id", parsed.data.target_user_id)
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ user: data });
  }

  const { data, error } = await supabase
    .from("abuse_reports")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.report_id)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ report: data });
}
