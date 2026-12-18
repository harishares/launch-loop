import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const createExpSchema = z.object({
  workspace_id: z.string().uuid(),
  problem_hypothesis: z.string().min(5).max(1000),
  experiment_design: z.string().min(5).max(1500),
  target_audience: z.string().min(2).max(400),
  required_resources: z.string().max(400).optional(),
  expected_evidence: z.string().min(5).max(1000),
  success_criteria: z.string().min(5).max(1000),
  interview_questions: z.array(z.string().max(300)).default([]),
});

const patchExpSchema = z.object({
  id: z.string().uuid(),
  status: z
    .enum([
      "not_tested",
      "testing",
      "evidence_collected",
      "validated",
      "needs_further_validation",
    ])
    .optional(),
  interview_findings: z.array(z.string().max(500)).optional(),
  willingness_to_pay: z.string().max(300).optional(),
  objections: z.string().max(1000).optional(),
  result_summary: z.string().max(1000).optional(),
  next_decision: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createExpSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid experiment fields" }, { status: 400 });

  const { data, error } = await supabase
    .from("validation_experiments")
    .insert({ user_id: user.id, ...parsed.data })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ experiment: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = patchExpSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

  const { id, ...updates } = parsed.data;
  const { data, error } = await supabase
    .from("validation_experiments")
    .update(updates)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ experiment: data });
}
