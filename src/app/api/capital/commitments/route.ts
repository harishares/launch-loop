import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const createCommitmentSchema = z.object({
  listing_id: z.string().uuid(),
  investor_tier: z.enum(["high_tier", "mid_tier_community"]),
  investment_model: z.enum(["equity", "profit_sharing"]),
  amount_inr: z.number().min(100),
  proposed_terms: z.string().max(1000).optional(),
});

const patchCommitmentSchema = z.object({
  id: z.string().uuid(),
  commitment_stage: z.enum([
    "interest",
    "negotiating",
    "term_sheet_proposed",
    "withdrawn",
  ]),
  proposed_terms: z.string().max(1000).optional(),
});

export async function GET() {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [{ data: commitments }, { data: investorProfile }] = await Promise.all([
    supabase
      .from("capital_commitments")
      .select("*, capital_listings(business_name, industry, compliance_status, transactions_enabled)")
      .order("created_at", { ascending: false }),
    supabase
      .from("capital_investor_profiles")
      .select("*")
      .eq("user_id", user.id)
      .single(),
  ]);

  return NextResponse.json({
    commitments: commitments || [],
    investorProfile: investorProfile || null,
  });
}

export async function POST(request: Request) {
  const { supabase, user, profile } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user || !profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createCommitmentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid commitment input" }, { status: 400 });

  const { data: listing } = await supabase
    .from("capital_listings")
    .select("*")
    .eq("id", parsed.data.listing_id)
    .single();

  if (!listing) return NextResponse.json({ error: "Business listing not found" }, { status: 404 });

  // MANDATORY COMPLIANCE RULE: No compliance clearance = no investment activation
  if (!listing.is_capital_active || listing.compliance_status !== "capital_ready") {
    return NextResponse.json(
      {
        error:
          "Investment activation is blocked: this business has not completed mandatory compliance clearance (PRE-LAUNCH STATUS).",
      },
      { status: 403 }
    );
  }

  if (parsed.data.amount_inr < Number(listing.min_contribution_inr || 500)) {
    return NextResponse.json(
      { error: `Minimum contribution is ₹${listing.min_contribution_inr}` },
      { status: 400 }
    );
  }

  // Keep regulated transactions disabled: record proposed interest/terms only
  const { data: commitment, error } = await supabase
    .from("capital_commitments")
    .insert({
      listing_id: listing.id,
      investor_id: user.id,
      investor_tier: parsed.data.investor_tier,
      investment_model: parsed.data.investment_model,
      amount_inr: parsed.data.amount_inr,
      proposed_terms:
        parsed.data.proposed_terms ||
        "Proposed interest (regulated payment execution disabled pending legal framework).",
      commitment_stage: "interest",
      is_legally_completed: false,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await supabase.from("notifications").insert({
    user_id: listing.owner_id,
    type: "capital_interest",
    title: `New ${parsed.data.investor_tier.replace(/_/g, " ")} interest in ${listing.business_name}`,
    body: `${profile.full_name || profile.email} proposed ₹${parsed.data.amount_inr} (${parsed.data.investment_model.replace("_", " ")}).`,
    link_url: "/capital",
  });

  return NextResponse.json({ commitment }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = patchCommitmentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

  const { id, ...updates } = parsed.data;
  const { data, error } = await supabase
    .from("capital_commitments")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 403 });
  return NextResponse.json({ commitment: data });
}
