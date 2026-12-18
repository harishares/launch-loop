import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";
import {
  AiNotConfiguredError,
  AiRateLimitError,
  extractJsonObject,
  invokeServerAi,
} from "@/lib/ai/orchestrator";
import {
  ANGEL_SYSTEM_PROMPT,
  formatWorkspaceContext,
  GUIDE_SYSTEM_PROMPT,
  JUDGE_SYSTEM_PROMPT,
  PRODUCT_EVAL_SYSTEM_PROMPT,
} from "@/lib/ai/prompts";
import type { StartupWorkspace } from "@/types/launchloop";

const analyzeSchema = z.object({
  workspace_id: z.string().uuid(),
  mode: z.enum(["angel", "judge", "guide", "triangle", "product_evaluation"]),
});

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = analyzeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid analysis request" }, { status: 400 });
  }

  const { workspace_id, mode } = parsed.data;
  const { data: workspace } = await supabase
    .from("startup_workspaces")
    .select("*")
    .eq("id", workspace_id)
    .eq("owner_id", user.id)
    .single();

  if (!workspace) {
    return NextResponse.json({ error: "Startup workspace not found" }, { status: 404 });
  }

  const { data: prior } = await supabase
    .from("ai_analyses")
    .select("analysis_type, structured_output, created_at")
    .eq("workspace_id", workspace_id)
    .order("created_at", { ascending: false })
    .limit(4);

  const priorSummary =
    prior && prior.length > 0
      ? prior
          .map(
            (p) =>
              `[${p.analysis_type.toUpperCase()} @ ${p.created_at}]: ${JSON.stringify(p.structured_output).slice(0, 700)}`
          )
          .join("\n")
      : undefined;

  const baseContext = formatWorkspaceContext(workspace as StartupWorkspace, priorSummary);

  try {
    if (mode === "triangle") {
      // STEP 2: ANGEL
      const angelRes = await invokeServerAi({
        supabase,
        userId: user.id,
        agentName: "ANGEL",
        systemPrompt: ANGEL_SYSTEM_PROMPT,
        userPrompt: `${baseContext}\n\nPerform ANGEL Opportunity Assessment.`,
        jsonMode: true,
      });
      const angelJson = extractJsonObject<Record<string, unknown>>(angelRes.text);

      // STEP 3: JUDGE challenges ANGEL & idea
      const judgeRes = await invokeServerAi({
        supabase,
        userId: user.id,
        agentName: "JUDGE",
        systemPrompt: JUDGE_SYSTEM_PROMPT,
        userPrompt: `${baseContext}\n\nANGEL'S OPPORTUNITY CLAIMS:\n${JSON.stringify(angelJson)}\n\nNow perform JUDGE Brutally Honest Evaluation.`,
        jsonMode: true,
      });
      const judgeJson = extractJsonObject<Record<string, unknown>>(judgeRes.text);

      // STEP 4: GUIDE converts ANGEL + JUDGE into concrete roadmap
      const guideRes = await invokeServerAi({
        supabase,
        userId: user.id,
        agentName: "GUIDE",
        systemPrompt: GUIDE_SYSTEM_PROMPT,
        userPrompt: `${baseContext}\n\nANGEL:\n${JSON.stringify(angelJson)}\n\nJUDGE:\n${JSON.stringify(judgeJson)}\n\nNow synthesize GUIDE Execution Strategy.`,
        jsonMode: true,
      });
      const guideJson = extractJsonObject<Record<string, unknown>>(guideRes.text);

      // STEP 5: Consolidated 16-section report structure
      const consolidated = {
        startup_overview: `${workspace.name} (${workspace.product_type}, stage: ${workspace.stage}) — ${workspace.idea_summary}`,
        problem_and_solution: {
          problem: workspace.problem || workspace.idea_summary,
          solution: workspace.solution || "See workspace summary",
        },
        angel: angelJson,
        judge: judgeJson,
        guide: guideJson,
        advisory_notice:
          "AI Triangle Analysis is advisory decision support based on user-supplied context; it is not a guarantee of market demand or investment.",
      };

      const totalTokens = angelRes.tokensUsed + judgeRes.tokensUsed + guideRes.tokensUsed;

      const { data: saved, error } = await supabase
        .from("ai_analyses")
        .insert({
          workspace_id,
          user_id: user.id,
          analysis_type: "triangle",
          structured_output: consolidated,
          provider: guideRes.provider,
          model: guideRes.model,
          tokens_used: totalTokens,
          is_advisory: true,
        })
        .select("*")
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await supabase.from("notifications").insert({
        user_id: user.id,
        type: "ai_analysis_complete",
        title: `Triangle Analysis ready for ${workspace.name}`,
        link_url: `/startup-engine?w=${workspace_id}`,
      });

      return NextResponse.json({ analysis: saved });
    }

    const promptMap = {
      angel: { sys: ANGEL_SYSTEM_PROMPT, agent: "ANGEL" },
      judge: { sys: JUDGE_SYSTEM_PROMPT, agent: "JUDGE" },
      guide: { sys: GUIDE_SYSTEM_PROMPT, agent: "GUIDE" },
      product_evaluation: { sys: PRODUCT_EVAL_SYSTEM_PROMPT, agent: "ProductEvaluation" },
    }[mode];

    const res = await invokeServerAi({
      supabase,
      userId: user.id,
      agentName: promptMap.agent,
      systemPrompt: promptMap.sys,
      userPrompt: `${baseContext}\n\nRun ${promptMap.agent} evaluation now.`,
      jsonMode: true,
    });

    const structured = extractJsonObject<Record<string, unknown>>(res.text);

    const { data: saved, error } = await supabase
      .from("ai_analyses")
      .insert({
        workspace_id,
        user_id: user.id,
        analysis_type: mode,
        structured_output: structured,
        provider: res.provider,
        model: res.model,
        tokens_used: res.tokensUsed,
        is_advisory: true,
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ analysis: saved });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "AI_NOT_CONFIGURED" },
        { status: 503 }
      );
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
