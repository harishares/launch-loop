import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";
import { canActivateCapital, isValidComplianceTransition } from "@/lib/compliance";
import type { ComplianceStatus } from "@/types/capital";

const complianceReviewSchema = z.object({
  listing_id: z.string().uuid(),
  next_status: z.enum([
    "pre_launch",
    "draft",
    "submitted",
    "document_review",
    "professional_review",
    "regulatory_clearance",
    "approved",
    "capital_ready",
  ]),
  compliance_checklist: z.record(z.string(), z.boolean()).optional(),
  reviewer_notes: z.string().max(1000).optional(),
});

export async function PATCH(request: Request) {
  const { supabase, user, profile } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user || !profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const isAdmin =
    profile.primary_role === "admin" || (profile.verified_roles || []).includes("admin");
  if (!isAdmin) {
    return NextResponse.json(
      { error: "Only verified compliance admins can approve or activate Capital listings." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = complianceReviewSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid compliance payload" }, { status: 400 });

  const { data: existing } = await supabase
    .from("capital_listings")
    .select("*")
    .eq("id", parsed.data.listing_id)
    .single();

  if (!existing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

  const mergedChecklist = {
    ...(existing.compliance_checklist as Record<string, boolean>),
    ...(parsed.data.compliance_checklist || {}),
  };

  if (
    !isValidComplianceTransition(
      existing.compliance_status as ComplianceStatus,
      parsed.data.next_status
    )
  ) {
    return NextResponse.json(
      {
        error: `Invalid compliance transition from ${existing.compliance_status} to ${parsed.data.next_status}. Must follow Draft → Submitted → Document Review → Professional Review → Regulatory Clearance → Approved → Capital Ready.`,
      },
      { status: 400 }
    );
  }

  const activationCheck = canActivateCapital(parsed.data.next_status, mergedChecklist);
  if (!activationCheck.allowed) {
    return NextResponse.json(
      {
        error: "Cannot mark Capital Ready until all mandatory compliance checks are verified.",
        missingKeys: activationCheck.missingKeys,
      },
      { status: 400 }
    );
  }

  const isReady = parsed.data.next_status === "capital_ready";

  const { data: updated, error } = await supabase
    .from("capital_listings")
    .update({
      compliance_status: parsed.data.next_status,
      compliance_checklist: mergedChecklist,
      is_capital_active: isReady,
      reviewer_notes: parsed.data.reviewer_notes ?? existing.reviewer_notes,
      ...(isReady ? { approved_by: user.id, approved_at: new Date().toISOString() } : {}),
    })
    .eq("id", existing.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await supabase.from("notifications").insert({
    user_id: existing.owner_id,
    type: "capital_compliance_update",
    title: `Capital Compliance: ${existing.business_name} is now ${parsed.data.next_status.replace(/_/g, " ")}`,
    link_url: "/capital",
  });

  return NextResponse.json({ listing: updated });
}
