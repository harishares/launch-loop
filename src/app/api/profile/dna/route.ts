import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const createSkillSchema = z.object({
  skill_name: z.string().min(1).max(80),
  category: z.enum(["technical", "creative", "business", "communication"]),
  proficiency_score: z.number().int().min(1).max(100).default(50),
  evidence_summary: z.string().min(3).max(500).default("Self-declared in profile"),
  evidence_url: z.string().max(300).optional(),
  is_public: z.boolean().default(true),
});

const patchSkillSchema = z.object({
  id: z.string().uuid(),
  is_public: z.boolean().optional(),
  challenged_by_user: z.boolean().optional(),
  challenge_note: z.string().max(500).optional(),
  proficiency_score: z.number().int().min(1).max(100).optional(),
  evidence_summary: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createSkillSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid skill input" }, { status: 400 });
  }

  // User-submitted skills always start as 'self_declared'—never forged as verified
  const { data, error } = await supabase
    .from("individual_dna_skills")
    .upsert(
      {
        user_id: user.id,
        skill_name: parsed.data.skill_name.trim(),
        category: parsed.data.category,
        tier: "self_declared",
        proficiency_score: parsed.data.proficiency_score,
        evidence_summary: parsed.data.evidence_summary.trim(),
        evidence_url: parsed.data.evidence_url || null,
        is_public: parsed.data.is_public,
      },
      { onConflict: "user_id,skill_name,tier" }
    )
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ skill: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = patchSkillSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const { id, ...updates } = parsed.data;
  const { data, error } = await supabase
    .from("individual_dna_skills")
    .update(updates)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ skill: data });
}

export async function DELETE(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing skill id" }, { status: 400 });

  const { error } = await supabase
    .from("individual_dna_skills")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ deleted: true });
}
