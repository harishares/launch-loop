import { NextResponse } from "next/server";
import { z } from "zod";
import { computeProfileCompletion, getAuthenticatedContext } from "@/lib/auth";

const updateProfileSchema = z.object({
  full_name: z.string().max(120).optional(),
  headline: z.string().max(180).optional(),
  bio: z.string().max(2000).optional(),
  primary_role: z
    .enum(["student", "founder", "developer", "designer", "marketer", "mentor", "investor"])
    .optional(),
  location: z.string().max(120).optional(),
  remote_preference: z.enum(["remote", "hybrid", "onsite"]).optional(),
  availability_hours_per_week: z.number().int().min(0).max(80).optional(),
  career_objectives: z.string().max(1000).optional(),
  interests: z.array(z.string().max(60)).max(20).optional(),
  github_url: z.string().max(300).optional(),
  linkedin_url: z.string().max(300).optional(),
  portfolio_url: z.string().max(300).optional(),
  institution: z.string().max(160).optional(),
  visibility: z.enum(["public", "ecosystem", "private"]).optional(),
  onboarding_completed: z.boolean().optional(),
});

export async function GET() {
  const { supabase, user, profile } = await getAuthenticatedContext();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [{ data: skills }, { data: metrics }] = await Promise.all([
    supabase
      .from("individual_dna_skills")
      .select("*")
      .eq("user_id", user.id)
      .order("proficiency_score", { ascending: false }),
    supabase
      .from("individual_dna_metrics")
      .select("*")
      .eq("user_id", user.id)
      .single(),
  ]);

  return NextResponse.json({ profile, skills: skills || [], metrics: metrics || null });
}

export async function PATCH(request: Request) {
  const { supabase, user, profile } = await getAuthenticatedContext();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  if (!user || !profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const merged = { ...profile, ...parsed.data };
    const verifiedRoles = new Set(profile.verified_roles || [profile.primary_role]);
    if (parsed.data.primary_role) {
      verifiedRoles.add(parsed.data.primary_role);
    }

    const profile_completion = computeProfileCompletion(merged);

    const { data: updated, error } = await supabase
      .from("profiles")
      .update({
        ...parsed.data,
        verified_roles: Array.from(verifiedRoles),
        profile_completion,
      })
      .eq("id", user.id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ profile: updated });
  } catch {
    return NextResponse.json({ error: "Malformed JSON request" }, { status: 400 });
  }
}
