import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const createPositionSchema = z.object({
  title: z.string().min(2).max(120),
  role_type: z
    .enum(["student", "founder", "developer", "designer", "marketer", "mentor", "investor"])
    .default("developer"),
  required_skills: z.array(z.string().max(60)).max(20).default([]),
  description: z.string().min(5).max(1500),
  commitment_type: z
    .enum(["equity", "paid", "internship", "collaboration", "volunteer"])
    .default("collaboration"),
  hours_per_week: z.number().int().min(1).max(60).default(10),
  is_remote: z.boolean().default(true),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: proj } = await supabase
    .from("projects")
    .select("owner_id, required_skills")
    .eq("id", id)
    .single();

  if (!proj || proj.owner_id !== user.id) {
    return NextResponse.json({ error: "Only the project owner can publish positions" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createPositionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid position payload" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("project_positions")
    .insert({ project_id: id, ...parsed.data })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // Keep Project DNA required_skills synchronized with published position skills
  const mergedSkills = Array.from(
    new Set([...(proj.required_skills || []), ...parsed.data.required_skills])
  );
  await supabase.from("projects").update({ required_skills: mergedSkills }).eq("id", id);

  return NextResponse.json({ position: data }, { status: 201 });
}
