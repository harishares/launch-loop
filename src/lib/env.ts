export interface IntegrationStatus {
  supabaseConfigured: boolean;
  supabaseAdminConfigured: boolean;
  aiConfigured: boolean;
  aiProvider: "gemini" | "openai" | "ollama" | "none";
  tavilyConfigured: boolean;
}

export function getPublicSupabaseEnv(): { url: string; anonKey: string } {
  return {
    url: (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim(),
    anonKey: (
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      ""
    ).trim(),
  };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getPublicSupabaseEnv();
  return Boolean(
    url &&
      anonKey &&
      !url.includes("your-project-ref") &&
      !anonKey.includes("your-supabase-anon-key") &&
      url.startsWith("https://")
  );
}

export function getServerIntegrationStatus(): IntegrationStatus {
  const supabaseConfigured = isSupabaseConfigured();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const supabaseAdminConfigured =
    supabaseConfigured &&
    Boolean(serviceKey) &&
    !serviceKey.includes("your-supabase-service-role-key");

  const preferred = (process.env.AI_PROVIDER || "auto").toLowerCase();
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY?.trim());
  const hasOllama = Boolean(process.env.OLLAMA_BASE_URL?.trim()) && preferred === "ollama";

  let aiProvider: IntegrationStatus["aiProvider"] = "none";
  if (preferred === "gemini" && hasGemini) aiProvider = "gemini";
  else if (preferred === "openai" && hasOpenAI) aiProvider = "openai";
  else if (preferred === "ollama" && process.env.OLLAMA_BASE_URL?.trim()) aiProvider = "ollama";
  else if (preferred === "auto") {
    if (hasGemini) aiProvider = "gemini";
    else if (hasOpenAI) aiProvider = "openai";
    else if (hasOllama) aiProvider = "ollama";
  }

  return {
    supabaseConfigured,
    supabaseAdminConfigured,
    aiConfigured: aiProvider !== "none",
    aiProvider,
    tavilyConfigured: Boolean(process.env.TAVILY_API_KEY?.trim()),
  };
}
