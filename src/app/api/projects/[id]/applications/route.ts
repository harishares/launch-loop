import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";
import { computeExplainableMatch } from "@/lib/matchmaking";
import type { IndividualDnaSkill, Profile, Project } from "@/types/launchloop";

const applySchema = z.object({
  position_id: z.string().uuid().optional().nullable(),
  cover_note: z.string().min(10).max(2000),
});

const reviewSchema = z.object({
  application_id: z.string().uuid(),
  status: z.enum(["accepted", "rejected"]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { supabase, user, profile } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user || !profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = applySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please include a cover note (min 10 chars)" }, { status: 400 });
  }

  const [{ data: project }, { data: candidateSkills }, { data: existingMembers }] =
    await Promise.all([
      supabase.from("projects").select("*").eq("id", id).single(),
      supabase.from("individual_dna_skills").select("*").eq("user_id", user.id),
      supabase
        .from("project_members")
        .select("profiles(primary_role)")
        .eq("project_id", id),
    ]);

  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

  const teamRoles = (existingMembers || [])
    .map((m) => (m.profiles as { primary_role?: string } | null)?.primary_role)
    .filter((r): r is string => Boolean(r));

  const explanation = computeExplainableMatch({
    candidate: profile as Profile,
    candidateSkills: (candidateSkills as IndividualDnaSkill[]) || [],
    project: project as Project,
    existingTeamRoles: teamRoles,
  });

  const { data: app, error } = await supabase
    .from("project_applications")
    .insert({
      project_id: id,
      position_id: parsed.data.position_id ?? null,
      applicant_id: user.id,
      cover_note: parsed.data.cover_note.trim(),
      match_score: explanation.compatibilityScore,
      match_explanation: explanation,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await supabase.from("notifications").insert({
    user_id: project.owner_id,
    type: "project_application",
    title: `New application for ${project.title}`,
    body: `${profile.full_name || profile.email} applied (${explanation.compatibilityScore}% DNA compatibility).`,
    link_url: `/projects/${id}`,
  });

  return NextResponse.json({ application: app }, { status: 201 });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: project } = await supabase
    .from("projects")
    .select("id, owner_id, title")
    .eq("id", id)
    .single();

  if (!project || project.owner_id !== user.id) {
    return NextResponse.json({ error: "Only the project owner can review applications" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review payload" }, { status: 400 });
  }

  const { data: app, error } = await supabase
    .from("project_applications")
    .update({ status: parsed.data.status, reviewed_by: user.id })
    .eq("id", parsed.data.application_id)
    .eq("project_id", id)
    .select("*")
    .single();

  if (error || !app) {
    return NextResponse.json({ error: error?.message || "Application not found" }, { status: 404 });
  }

  if (parsed.data.status === "accepted") {
    await supabase.from("project_members").upsert(
      {
        project_id: id,
        user_id: app.applicant_id,
        member_role: "member",
        title: "Team Member",
      },
      { onConflict: "project_id,user_id" }
    );
  }

  await supabase.from("notifications").insert({
    user_id: app.applicant_id,
    type: "application_update",
    title: `Application ${parsed.data.status} for ${project.title}`,
    body:
      parsed.data.status === "accepted"
        ? "Welcome to the team! Open the project workspace to collaborate."
        : "Your application status has been updated by the founder.",
    link_url: `/projects/${id}`,
  });

  return NextResponse.json({ application: app });
}
