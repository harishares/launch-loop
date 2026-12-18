import { getServerIntegrationStatus } from "@/lib/env";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface AiInvocationResult {
  text: string;
  provider: "gemini" | "openai" | "ollama";
  model: string;
  tokensUsed: number;
}

export class AiNotConfiguredError extends Error {
  constructor(message = "No AI provider is configured in .env.local.") {
    super(message);
    this.name = "AiNotConfiguredError";
  }
}

export class AiRateLimitError extends Error {
  constructor(message = "AI rate limit reached. Please wait before running more analyses.") {
    super(message);
    this.name = "AiRateLimitError";
  }
}

export async function enforceAiRateLimit(
  supabase: SupabaseClient,
  userId: string,
  agentName: string
): Promise<void> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("ai_usage_logs")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", oneHourAgo);

  if ((count ?? 0) >= 45) {
    await supabase.from("ai_usage_logs").insert({
      user_id: userId,
      agent_name: agentName,
      provider: "rate_limiter",
      model: "n/a",
      status: "rate_limited",
      error_message: "Hourly quota (45 calls/hr) exceeded",
    });
    throw new AiRateLimitError();
  }
}

export async function invokeServerAi(params: {
  supabase?: SupabaseClient;
  userId?: string;
  agentName: string;
  systemPrompt: string;
  userPrompt: string;
  jsonMode?: boolean;
}): Promise<AiInvocationResult> {
  const status = getServerIntegrationStatus();
  if (!status.aiConfigured || status.aiProvider === "none") {
    throw new AiNotConfiguredError(
      "No AI provider configured. Add GEMINI_API_KEY, OPENAI_API_KEY, or OLLAMA_BASE_URL to .env.local."
    );
  }

  if (params.supabase && params.userId) {
    await enforceAiRateLimit(params.supabase, params.userId, params.agentName);
  }

  const provider = status.aiProvider;
  let result: AiInvocationResult;

  try {
    if (provider === "gemini") {
      result = await callGemini(params);
    } else if (provider === "openai") {
      result = await callOpenAi(params);
    } else {
      result = await callOllama(params);
    }

    if (params.supabase && params.userId) {
      await params.supabase.from("ai_usage_logs").insert({
        user_id: params.userId,
        agent_name: params.agentName,
        provider: result.provider,
        model: result.model,
        status: "success",
      });
    }

    return result;
  } catch (err) {
    if (params.supabase && params.userId) {
      await params.supabase.from("ai_usage_logs").insert({
        user_id: params.userId,
        agent_name: params.agentName,
        provider,
        model: "configured",
        status: "error",
        error_message: err instanceof Error ? err.message.slice(0, 400) : "Unknown AI error",
      });
    }
    throw err;
  }
}

async function callGemini(params: {
  systemPrompt: string;
  userPrompt: string;
  jsonMode?: boolean;
}): Promise<AiInvocationResult> {
  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: params.systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: params.userPrompt }] }],
        generationConfig: {
          temperature: 0.4,
          ...(params.jsonMode ? { responseMimeType: "application/json" } : {}),
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const text =
    data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  if (!text) throw new Error("Gemini returned an empty response.");

  return {
    text,
    provider: "gemini",
    model,
    tokensUsed: Number(data?.usageMetadata?.totalTokenCount || 0),
  };
}

async function callOpenAi(params: {
  systemPrompt: string;
  userPrompt: string;
  jsonMode?: boolean;
}): Promise<AiInvocationResult> {
  const apiKey = process.env.OPENAI_API_KEY!.trim();
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      ...(params.jsonMode ? { response_format: { type: "json_object" } } : {}),
      messages: [
        { role: "system", content: params.systemPrompt },
        { role: "user", content: params.userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content || "";
  if (!text) throw new Error("OpenAI returned an empty response.");

  return {
    text,
    provider: "openai",
    model,
    tokensUsed: Number(data?.usage?.total_tokens || 0),
  };
}

async function callOllama(params: {
  systemPrompt: string;
  userPrompt: string;
  jsonMode?: boolean;
}): Promise<AiInvocationResult> {
  const baseUrl = (process.env.OLLAMA_BASE_URL || "http://localhost:11434").replace(/\/$/, "");
  const model = process.env.OLLAMA_MODEL?.trim() || "llama3.1";

  const res = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      ...(params.jsonMode ? { format: "json" } : {}),
      messages: [
        { role: "system", content: params.systemPrompt },
        { role: "user", content: params.userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Ollama API error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const text = data?.message?.content || "";
  if (!text) throw new Error("Ollama returned an empty response.");

  return {
    text,
    provider: "ollama",
    model,
    tokensUsed: Number(data?.eval_count || 0),
  };
}

export function extractJsonObject<T>(rawText: string): T {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  return JSON.parse(cleaned) as T;
}
