import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";
import {
  AiNotConfiguredError,
  AiRateLimitError,
  invokeServerAi,
} from "@/lib/ai/orchestrator";
import { formatWorkspaceContext } from "@/lib/ai/prompts";
import type { StartupWorkspace } from "@/types/launchloop";

const chatSchema = z.object({
  workspace_id: z.string().uuid(),
  mode: z.enum(["angel", "judge", "guide", "triangle"]),
  message: z.string().min(2).max(2000),
});

const MODE_PERSONAS: Record<string, string> = {
  angel:
    "You are ANGEL (optimistic, strategic opportunity finder). Answer the founder's follow-up question realistically without inventing demand.",
  judge:
    "You are JUDGE (sceptical, direct investor/ideathon judge). Challenge assumptions honestly without softening flaws.",
  guide:
    "You are GUIDE (practical execution strategist). Give concrete actions, priorities, resources, and measurable milestones.",
  triangle:
    "You are LaunchLoop's TRIANGLE Moderator synthesizing ANGEL (opportunities), JUDGE (critical risks), and GUIDE (execution plan).",
};

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid chat message" }, { status: 400 });

  const { workspace_id, mode, message } = parsed.data;
  const { data: workspace } = await supabase
    .from("startup_workspaces")
    .select("*")
    .eq("id", workspace_id)
    .eq("owner_id", user.id)
    .single();

  if (!workspace) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });

  const { data: convo } = await supabase
    .from("ai_conversations")
    .upsert(
      { workspace_id, user_id: user.id, mode },
      { onConflict: "workspace_id,user_id,mode" }
    )
    .select("*")
    .single();

  if (!convo) return NextResponse.json({ error: "Failed to open AI thread" }, { status: 400 });

  await supabase.from("ai_messages").insert({
    conversation_id: convo.id,
    role: "user",
    content: message.trim(),
  });

  const [{ data: history }, { data: analyses }] = await Promise.all([
    supabase
      .from("ai_messages")
      .select("role, content")
      .eq("conversation_id", convo.id)
      .order("created_at", { ascending: true })
      .limit(12),
    supabase
      .from("ai_analyses")
      .select("analysis_type, structured_output")
      .eq("workspace_id", workspace_id)
      .order("created_at", { ascending: false })
      .limit(3),
  ]);

  const priorAnalysesText = (analyses || [])
    .map((a) => `${a.analysis_type.toUpperCase()}: ${JSON.stringify(a.structured_output).slice(0, 800)}`)
    .join("\n");

  const context = formatWorkspaceContext(workspace as StartupWorkspace, priorAnalysesText);
  const transcript = (history || [])
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join("\n");

  try {
    const res = await invokeServerAi({
      supabase,
      userId: user.id,
      agentName: `${mode.toUpperCase()}_CHAT`,
      systemPrompt: `${MODE_PERSONAS[mode]}\n\nRemember: all analysis is advisory. Be concise, structured, and grounded in the workspace context.`,
      userPrompt: `${context}\n\nCONVERSATION:\n${transcript}`,
      jsonMode: false,
    });

    const { data: savedReply } = await supabase
      .from("ai_messages")
      .insert({
        conversation_id: convo.id,
        role: "assistant",
        content: res.text,
        provider: res.provider,
        model: res.model,
      })
      .select("*")
      .single();

    return NextResponse.json({ reply: savedReply });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json({ error: err.message, code: "AI_NOT_CONFIGURED" }, { status: 503 });
    }
    if (err instanceof AiRateLimitError) {
      return NextResponse.json({ error: err.message, code: "RATE_LIMITED" }, { status: 429 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI chat failed" },
      { status: 502 }
    );
  }
}
