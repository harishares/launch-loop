import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";
import {
  AiNotConfiguredError,
  AiRateLimitError,
  extractJsonObject,
  invokeServerAi,
} from "@/lib/ai/orchestrator";

const insightsSchema = z.object({
  context_type: z.enum(["formation", "capital_listing"]),
  context_id: z.string().uuid(),
  mode: z.enum(["angel", "judge", "guide", "triangle"]).default("triangle"),
});

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = insightsSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  let contextText = "";
  if (parsed.data.context_type === "formation") {
    const [{ data: f }, { data: docs }] = await Promise.all([
      supabase.from("business_formations").select("*").eq("id", parsed.data.context_id).single(),
      supabase.from("formation_documents").select("title, status").eq("formation_id", parsed.data.context_id),
    ]);
    if (!f) return NextResponse.json({ error: "Formation not found" }, { status: 404 });
    contextText = `BUSINESS FORMATION:
- Name: ${f.business_name}
- Activity: ${f.business_activity}
- Structure: ${f.selected_structure || f.recommended_structure}
- Founders: ${f.founders_count}, Capital (INR): ${f.initial_capital_inr}
- Status: ${f.registration_status}
- Documents: ${(docs || []).map((d) => `${d.title}: ${d.status}`).join(", ")}`;
  } else {
    const { data: l } = await supabase
      .from("capital_listings")
      .select("*")
      .eq("id", parsed.data.context_id)
      .single();
    if (!l) return NextResponse.json({ error: "Capital listing not found" }, { status: 404 });
    contextText = `LAUNCHLOOP CAPITAL LISTING:
- Business: ${l.business_name} (${l.industry})
- Summary: ${l.summary}
- Investor Category: ${l.investor_category}, Model: ${l.investment_model}
- Target (INR): ${l.target_amount_inr}, Min Contribution (INR): ${l.min_contribution_inr}
- Compliance Status: ${l.compliance_status} (Active: ${l.is_capital_active})
- Regulatory Requirements: ${JSON.stringify(l.regulatory_requirements)}`;
  }

  try {
    const res = await invokeServerAi({
      supabase,
      userId: user.id,
      agentName: `CAPITAL_FORMATION_${parsed.data.mode.toUpperCase()}`,
      systemPrompt: `You are LaunchLoop's integrated ANGEL, JUDGE, and GUIDE Startup Engine evaluating a Business Formation or LaunchLoop Capital opportunity.
- ANGEL: Identifies business opportunities, investment potential, and strengths (never guaranteeing returns).
- JUDGE: Identifies financial weaknesses, risks, missing documents, regulatory gaps, and business problems.
- GUIDE: Recommends improvements, explains registration/compliance steps, and creates actionable checklists.
Return valid JSON:
{
  "angel": { "opportunities": string[], "investment_potential": string, "strengths": string[] },
  "judge": { "financial_weaknesses": string[], "missing_documents_or_risks": string[], "critical_concerns": string[] },
  "guide": { "improvements": string[], "registration_and_compliance_steps": string[], "action_checklist": string[] },
  "advisory_notice": string
}`,
      userPrompt: `${contextText}\n\nProvide integrated ANGEL, JUDGE, and GUIDE analysis (primary focus: ${parsed.data.mode.toUpperCase()}).`,
      jsonMode: true,
    });

    const structured = extractJsonObject<Record<string, unknown>>(res.text);
    return NextResponse.json({ insights: structured, provider: res.provider, model: res.model });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json({ error: err.message, code: "AI_NOT_CONFIGURED" }, { status: 503 });
    }
    if (err instanceof AiRateLimitError) {
      return NextResponse.json({ error: err.message, code: "RATE_LIMITED" }, { status: 429 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI analysis failed" },
      { status: 502 }
    );
  }
}
