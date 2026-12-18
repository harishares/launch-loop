import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const createWorkspaceSchema = z.object({
  project_id: z.string().uuid().optional().nullable(),
  name: z.string().min(2).max(140),
  product_type: z
    .enum([
      "saas",
      "mobile_app",
      "website",
      "digital_product",
      "physical_product",
      "service",
      "business_model",
      "early_startup",
    ])
    .default("saas"),
  idea_summary: z.string().min(10).max(3000),
  problem: z.string().max(2000).default(""),
  solution: z.string().max(2000).default(""),
  target_customer: z.string().max(1000).default(""),
  business_model: z.string().max(1000).default(""),
  stage: z.string().max(60).default("idea"),
  visibility: z.enum(["private", "mentors", "investors", "public"]).default("private"),
});

export async function GET() {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("startup_workspaces")
    .select("*")
    .eq("owner_id", user.id)
    .order("updated_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ workspaces: data || [] });
}

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createWorkspaceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid workspace details (summary min 10 chars)", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("startup_workspaces")
    .insert({
      owner_id: user.id,
      ...parsed.data,
      project_id: parsed.data.project_id ?? null,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ workspace: data }, { status: 201 });
}
