import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const feedbackSchema = z.object({
  project_id: z.string().uuid(),
  rating: z.number().int().min(1).max(5).optional(),
  feedback: z.string().min(5).max(2000),
});

export async function POST(request: Request) {
  const { supabase, user, profile } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user || !profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["mentor", "admin"].includes(profile.primary_role)) {
    return NextResponse.json({ error: "Mentor role required" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid feedback" }, { status: 400 });

  const { data, error } = await supabase
    .from("mentor_feedback")
    .insert({
      project_id: parsed.data.project_id,
      mentor_id: user.id,
      rating: parsed.data.rating ?? 5,
      feedback: parsed.data.feedback,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ feedback: data }, { status: 201 });
}
