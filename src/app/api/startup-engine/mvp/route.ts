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

const createItemSchema = z.object({
  workspace_id: z.string().uuid(),
  horizon: z.enum(["7_day", "30_day", "90_day"]),
  feature_tier: z.enum(["essential", "secondary", "postponed"]).default("essential"),
  title: z.string().min(2).max(160),
  description: z.string().max(600).optional(),
  assignee_name: z.string().max(100).optional(),
  due_date: z.string().optional().nullable(),
});

const patchItemSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
  feature_tier: z.enum(["essential", "secondary", "postponed"]).optional(),
  horizon: z.enum(["7_day", "30_day", "90_day"]).optional(),
  title: z.string().max(160).optional(),
});

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);

  if (body?.generateWithAi && body?.workspace_id) {
    const { data: workspace } = await supabase
      .from("startup_workspaces")
      .select("*")
      .eq("id", body.workspace_id)
      .eq("owner_id", user.id)
      .single();
    if (!workspace) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });

    try {
      const res = await invokeServerAi({
        supabase,
        userId: user.id,
        agentName: "MVPPlanning",
        systemPrompt: `You are LaunchLoop's MVP Planning Agent. Convert the startup workspace into a practical 7-day, 30-day, and 90-day MVP plan distinguishing essential, secondary, and postponed features.
Return valid JSON:
{
  "items": [
    {
      "horizon": "7_day" | "30_day" | "90_day",
      "feature_tier": "essential" | "secondary" | "postponed",
      "title": string,
      "description": string
    }
  ]
}`,
        userPrompt: formatWorkspaceContext(workspace as StartupWorkspace),
        jsonMode: true,
      });

      const parsedAi = extractJsonObject<{
        items: {
          horizon: "7_day" | "30_day" | "90_day";
          feature_tier: "essential" | "secondary" | "postponed";
          title: string;
          description: string;
        }[];
      }>(res.text);

      const rows = (parsedAi.items || []).slice(0, 15).map((item) => ({
        workspace_id: workspace.id,
        user_id: user.id,
        horizon: item.horizon || "7_day",
        feature_tier: item.feature_tier || "essential",
        title: item.title,
        description: item.description,
      }));

      const { data: inserted, error } = await supabase
        .from("mvp_roadmap_items")
        .insert(rows)
        .select("*");

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ items: inserted || [] }, { status: 201 });
    } catch (err) {
      if (err instanceof AiNotConfiguredError) {
        return NextResponse.json({ error: err.message, code: "AI_NOT_CONFIGURED" }, { status: 503 });
      }
      if (err instanceof AiRateLimitError) {
        return NextResponse.json({ error: err.message, code: "RATE_LIMITED" }, { status: 429 });
      }
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "MVP generation failed" },
        { status: 502 }
      );
    }
  }

  const parsed = createItemSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid MVP item" }, { status: 400 });

  const { data, error } = await supabase
    .from("mvp_roadmap_items")
    .insert({ user_id: user.id, ...parsed.data })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ item: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = patchItemSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

  const { id, ...updates } = parsed.data;
  const { data, error } = await supabase
    .from("mvp_roadmap_items")
    .update(updates)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ item: data });
}
