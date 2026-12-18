import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";
import {
  AiNotConfiguredError,
  AiRateLimitError,
  extractJsonObject,
  invokeServerAi,
} from "@/lib/ai/orchestrator";

const assistantSchema = z.object({
  formation_id: z.string().uuid(),
  message: z.string().min(2).max(2000),
});

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = assistantSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid message" }, { status: 400 });

  const { data: formation } = await supabase
    .from("business_formations")
    .select("*")
    .eq("id", parsed.data.formation_id)
    .eq("owner_id", user.id)
    .single();

  if (!formation) return NextResponse.json({ error: "Formation record not found" }, { status: 404 });

  await supabase.from("formation_messages").insert({
    formation_id: formation.id,
    role: "user",
    content: parsed.data.message.trim(),
  });

  const { data: history } = await supabase
    .from("formation_messages")
    .select("role, content")
    .eq("formation_id", formation.id)
    .order("created_at", { ascending: true })
    .limit(10);

  try {
    const res = await invokeServerAi({
      supabase,
      userId: user.id,
      agentName: "BusinessFormationAI",
      systemPrompt: `You are LaunchLoop's Business Formation AI Assistant.
Your job:
1. Understand the business, founders, location, activities, and capital.
2. Recommend suitable structures from: sole_proprietorship, partnership, llp, opc, private_limited, public_limited, section_8.
3. Explain MCA, PAN, TAN, GST, and other applicable registrations.
4. Generate personalized document checklists and identify missing information.
5. Guide users through official government portals (mca.gov.in, incometax.gov.in, gst.gov.in).
6. Explicitly remind users that they must complete legally required signatures, OTP verification, declarations, and payments themselves.
7. NEVER pretend that a government application has been automatically submitted or approved.

Return valid JSON:
{
  "reply": string,
  "recommended_structure": "sole_proprietorship" | "partnership" | "llp" | "opc" | "private_limited" | "public_limited" | "section_8",
  "missing_information": string[],
  "document_checklist": string[],
  "portal_steps": string[],
  "compliance_disclaimer": string
}`,
      userPrompt: `BUSINESS FORMATION CONTEXT:
- Name: ${formation.business_name}
- Activity: ${formation.business_activity}
- Location: ${formation.location_state || "Unspecified"}, ${formation.location_country}
- Founders: ${formation.founders_count}
- Initial Capital (INR): ${formation.initial_capital_inr}
- Current Structure: ${formation.selected_structure || formation.recommended_structure}
- Registration Status: ${formation.registration_status}

CONVERSATION:
${(history || []).map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n")}`,
      jsonMode: true,
    });

    const structured = extractJsonObject<{
      reply: string;
      recommended_structure?: string;
      missing_information?: string[];
      document_checklist?: string[];
      portal_steps?: string[];
      compliance_disclaimer?: string;
    }>(res.text);

    const { data: savedMsg } = await supabase
      .from("formation_messages")
      .insert({
        formation_id: formation.id,
        role: "assistant",
        content: structured.reply,
        structured_payload: structured,
      })
      .select("*")
      .single();

    if (structured.recommended_structure || structured.missing_information) {
      await supabase
        .from("business_formations")
        .update({
          ...(structured.recommended_structure
            ? { recommended_structure: structured.recommended_structure }
            : {}),
          ...(structured.missing_information
            ? { missing_information: structured.missing_information }
            : {}),
        })
        .eq("id", formation.id);
    }

    return NextResponse.json({ message: savedMsg, structured });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json({ error: err.message, code: "AI_NOT_CONFIGURED" }, { status: 503 });
    }
    if (err instanceof AiRateLimitError) {
      return NextResponse.json({ error: err.message, code: "RATE_LIMITED" }, { status: 429 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Formation AI failed" },
      { status: 502 }
    );
  }
}
