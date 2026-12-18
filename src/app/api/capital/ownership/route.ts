import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const transferSchema = z.object({
  ownership_record_id: z.string().uuid(),
  transfer_pct: z.number().min(0.001).max(100),
  asking_amount_inr: z.number().min(1),
  reason: z.string().max(600).optional(),
});

export async function GET() {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [{ data: records }, { data: transfers }] = await Promise.all([
    supabase
      .from("capital_ownership_records")
      .select("*, capital_listings(business_name, industry)")
      .order("created_at", { ascending: false }),
    supabase
      .from("capital_transfer_requests")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  return NextResponse.json({
    ownershipRecords: records || [],
    transferRequests: transfers || [],
  });
}

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = transferSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid transfer request" }, { status: 400 });

  const { data: rec } = await supabase
    .from("capital_ownership_records")
    .select("*")
    .eq("id", parsed.data.ownership_record_id)
    .eq("investor_id", user.id)
    .single();

  if (!rec) return NextResponse.json({ error: "Ownership record not found" }, { status: 404 });

  const { data, error } = await supabase
    .from("capital_transfer_requests")
    .insert({
      ownership_record_id: rec.id,
      seller_id: user.id,
      transfer_pct: parsed.data.transfer_pct,
      asking_amount_inr: parsed.data.asking_amount_inr,
      reason: parsed.data.reason || "Permitted exit / transfer exploration",
      status: "requested",
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ transferRequest: data }, { status: 201 });
}
