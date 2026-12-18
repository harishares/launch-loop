import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";
import {
  AiNotConfiguredError,
  AiRateLimitError,
  extractJsonObject,
  invokeServerAi,
} from "@/lib/ai/orchestrator";
import { formatWorkspaceContext } from "@/lib/ai/prompts";
import type { StartupWorkspace } from "@/types/launchloop";

const researchSchema = z.object({
  workspace_id: z.string().uuid(),
});

const addCompetitorSchema = z.object({
  workspace_id: z.string().uuid(),
  name: z.string().min(1).max(120),
  competitor_type: z.enum(["direct", "indirect", "alternative"]).default("direct"),
  positioning: z.string().max(400).optional(),
  pricing_model: z.string().max(200).optional(),
  strengths: z.string().max(400).optional(),
  market_gap: z.string().max(400).optional(),
  source_url: z.string().max(300).optional(),
});

async function fetchTavilySources(query: string) {
  const apiKey = process.env.TAVILY_API_KEY?.trim();
  if (!apiKey) return [];
  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        max_results: 5,
        search_depth: "basic",
      }),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map(
      (r: { title?: string; url?: string; content?: string; published_date?: string }) => ({
        title: r.title || "External Source",
        url: r.url || "",
        published_date: r.published_date || "Date unavailable",
        snippet: (r.content || "").slice(0, 280),
      })
    );
  } catch {
    return [];
  }
}

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);

  if (body && "name" in body) {
    const parsedComp = addCompetitorSchema.safeParse(body);
    if (!parsedComp.success) {
      return NextResponse.json({ error: "Invalid competitor data" }, { status: 400 });
    }
    const { data: comp, error } = await supabase
      .from("competitors")
      .insert({ ...parsedComp.data, is_manual: true })
      .select("*")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ competitor: comp }, { status: 201 });
  }

  const parsed = researchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid workspace_id" }, { status: 400 });

  const { data: workspace } = await supabase
    .from("startup_workspaces")
    .select("*")
    .eq("id", parsed.data.workspace_id)
    .eq("owner_id", user.id)
    .single();

  if (!workspace) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });

  const externalSources = await fetchTavilySources(
    `${workspace.name} ${workspace.target_customer} market trends competitors`
  );

  try {
    const sysPrompt = `You are LaunchLoop's Market Research & Competitor Intelligence Agent.
STRICT INTEGRITY RULES:
1. NEVER invent or hallucinate TAM/SAM/SOM dollar market sizes unless directly present in the VERIFIED EXTERNAL SOURCES provided below.
2. When verified external sources are absent or partial, clearly list market sizing frameworks or hypotheses inside "explicit_assumptions" instead of presenting invented numbers as facts.
Return valid JSON:
{
  "industry_analysis": {
    "overview": string,
    "trends": string[],
    "growth_opportunities": string[],
    "emerging_technologies": string[]
  },
  "customer_analysis": {
    "target_groups": string[],
    "pain_points": string[],
    "buying_motivations": string[],
    "willingness_to_pay_signals": string
  },
  "market_opportunity": {
    "tam_note": string,
    "sam_note": string,
    "som_note": string,
    "geographic_opportunities": string[]
  },
  "competitors": [
    {
      "name": string,
      "competitor_type": "direct" | "indirect" | "alternative",
      "positioning": string,
      "pricing_model": string,
      "strengths": string,
      "market_gap": string,
      "source_url": string
    }
  ],
  "explicit_assumptions": string[]
}`;

    const aiRes = await invokeServerAi({
      supabase,
      userId: user.id,
      agentName: "MarketResearch",
      systemPrompt: sysPrompt,
      userPrompt: `${formatWorkspaceContext(workspace as StartupWorkspace)}\n\nVERIFIED EXTERNAL SOURCES:\n${
        externalSources.length > 0
          ? JSON.stringify(externalSources)
          : "No live web search API key configured (TAVILY_API_KEY not set). Do NOT invent market size figures; explicitly classify unverified estimates as assumptions."
      }`,
      jsonMode: true,
    });

    const parsedOutput = extractJsonObject<{
      industry_analysis: Record<string, unknown>;
      customer_analysis: Record<string, unknown>;
      market_opportunity: Record<string, unknown>;
      competitors?: {
        name: string;
        competitor_type: "direct" | "indirect" | "alternative";
        positioning: string;
        pricing_model: string;
        strengths: string;
        market_gap: string;
        source_url?: string;
      }[];
      explicit_assumptions: string[];
    }>(aiRes.text);

    const { data: savedResearch, error } = await supabase
      .from("market_research_records")
      .insert({
        workspace_id: workspace.id,
        user_id: user.id,
        industry_analysis: parsedOutput.industry_analysis || {},
        customer_analysis: parsedOutput.customer_analysis || {},
        market_opportunity: parsedOutput.market_opportunity || {},
        verified_sources: externalSources,
        explicit_assumptions: parsedOutput.explicit_assumptions || [],
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    if (parsedOutput.competitors && parsedOutput.competitors.length > 0) {
      await supabase.from("competitors").insert(
        parsedOutput.competitors.map((c) => ({
          workspace_id: workspace.id,
          name: c.name,
          competitor_type: c.competitor_type || "direct",
          positioning: c.positioning,
          pricing_model: c.pricing_model,
          strengths: c.strengths,
          market_gap: c.market_gap,
          source_url: c.source_url || null,
          is_manual: false,
        }))
      );
    }

    const { data: allCompetitors } = await supabase
      .from("competitors")
      .select("*")
      .eq("workspace_id", workspace.id)
      .order("created_at");

    return NextResponse.json({
      marketResearch: savedResearch,
      competitors: allCompetitors || [],
    });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json({ error: err.message, code: "AI_NOT_CONFIGURED" }, { status: 503 });
    }
    if (err instanceof AiRateLimitError) {
      return NextResponse.json({ error: err.message, code: "RATE_LIMITED" }, { status: 429 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Market research failed" },
      { status: 502 }
    );
  }
}
