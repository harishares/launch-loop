import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";
import {
  COMPLIANCE_CHECKLIST_KEYS,
  determineRegulatoryRequirements,
} from "@/lib/compliance";
import type { BusinessStructure } from "@/types/capital";

const createListingSchema = z.object({
  project_id: z.string().uuid().optional().nullable(),
  formation_id: z.string().uuid().optional().nullable(),
  business_name: z.string().min(2).max(140),
  summary: z.string().min(10).max(2000),
  industry: z.string().min(2).max(80).default("Technology"),
  investor_category: z.enum(["high_tier", "community", "both"]).default("both"),
  investment_model: z.enum(["equity", "profit_sharing", "both"]).default("equity"),
  target_amount_inr: z.number().min(1000).max(1000000000),
  min_contribution_inr: z.number().min(100).max(50000000).default(500),
  equity_offered_pct: z.number().min(0).max(100).optional().nullable(),
  profit_share_pct: z.number().min(0).max(100).optional().nullable(),
  profit_share_definition: z.string().max(500).optional().nullable(),
  business_structure: z
    .enum([
      "sole_proprietorship",
      "partnership",
      "llp",
      "opc",
      "private_limited",
      "public_limited",
      "section_8",
    ])
    .optional(),
  has_foreign_investment: z.boolean().default(false),
});

const founderSubmitSchema = z.object({
  id: z.string().uuid(),
  compliance_status: z.enum(["pre_launch", "draft", "submitted"]),
});

export async function GET(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const model = searchParams.get("model");
  const mineOnly = searchParams.get("mine") === "true";

  let query = supabase
    .from("capital_listings")
    .select("*")
    .order("updated_at", { ascending: false });

  if (mineOnly) {
    query = query.eq("owner_id", user.id);
  }
  if (category === "high_tier") {
    query = query.in("investor_category", ["high_tier", "both"]);
  } else if (category === "community") {
    query = query.in("investor_category", ["community", "both"]);
  }
  if (model === "equity") {
    query = query.in("investment_model", ["equity", "both"]);
  } else if (model === "profit_sharing") {
    query = query.in("investment_model", ["profit_sharing", "both"]);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ listings: data || [] });
}

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid capital listing fields" }, { status: 400 });
  }

  const { business_structure, has_foreign_investment, ...fields } = parsed.data;
  const regReqs = determineRegulatoryRequirements({
    structure: (business_structure as BusinessStructure) || null,
    investmentModel: fields.investment_model,
    investorCategory: fields.investor_category,
    targetAmountInr: fields.target_amount_inr,
    hasForeignInvestment: has_foreign_investment,
  });

  const initialChecklist: Record<string, boolean> = {};
  for (const item of COMPLIANCE_CHECKLIST_KEYS) {
    initialChecklist[item.key] = false;
  }

  // Always starts in pre_launch with is_capital_active = false and transactions_enabled = false
  const { data: listing, error } = await supabase
    .from("capital_listings")
    .insert({
      owner_id: user.id,
      ...fields,
      compliance_status: "pre_launch",
      is_capital_active: false,
      transactions_enabled: false,
      regulatory_requirements: regReqs,
      compliance_checklist: initialChecklist,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ listing }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = founderSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Founders can only move listings between pre_launch, draft, and submitted." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("capital_listings")
    .update({
      compliance_status: parsed.data.compliance_status,
      is_capital_active: false,
    })
    .eq("id", parsed.data.id)
    .eq("owner_id", user.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ listing: data });
}
