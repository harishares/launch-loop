import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";
import { createServiceRoleClient } from "@/lib/supabase/server";

const reportSchema = z.object({
  target_type: z.enum(["user", "project", "message"]),
  target_id: z.string().uuid(),
  reason: z.string().min(5).max(1000),
});

export async function GET() {
  // Data export for authenticated user
  const { supabase, user, profile } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [skills, projects, workspaces, analyses, contributions] = await Promise.all([
    supabase.from("individual_dna_skills").select("*").eq("user_id", user.id),
    supabase.from("projects").select("*").eq("owner_id", user.id),
    supabase.from("startup_workspaces").select("*").eq("owner_id", user.id),
    supabase.from("ai_analyses").select("*").eq("user_id", user.id),
    supabase.from("contributions").select("*").eq("user_id", user.id),
  ]);

  return NextResponse.json({
    exported_at: new Date().toISOString(),
    profile,
    individual_dna_skills: skills.data || [],
    projects: projects.data || [],
    startup_workspaces: workspaces.data || [],
    ai_analyses: analyses.data || [],
    contributions: contributions.data || [],
  });
}

export async function POST(request: Request) {
  // Submit abuse report
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid abuse report" }, { status: 400 });

  const { data, error } = await supabase
    .from("abuse_reports")
    .insert({ reporter_id: user.id, ...parsed.data })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ report: data }, { status: 201 });
}

export async function DELETE() {
  // Account deletion
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const adminClient = createServiceRoleClient();
  if (!adminClient) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SERVICE_ROLE_KEY is required on the server to permanently delete auth accounts.",
      },
      { status: 503 }
    );
  }

  const { error } = await adminClient.auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ deleted: true });
}
