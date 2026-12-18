import React from "react";
import { AlertTriangle, KeyRound } from "lucide-react";

export function SetupBanner({
  supabaseConfigured,
  aiConfigured,
  aiProvider,
}: {
  supabaseConfigured: boolean;
  aiConfigured?: boolean;
  aiProvider?: string;
}) {
  if (supabaseConfigured && (aiConfigured === undefined || aiConfigured)) {
    return null;
  }

  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
      <div className="flex flex-wrap items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <div className="space-y-1">
          {!supabaseConfigured && (
            <p>
              <strong className="font-semibold text-amber-100">Supabase configuration required:</strong>{" "}
              Copy <code className="rounded bg-black/30 px-1.5 py-0.5 text-xs">.env.local.example</code> to{" "}
              <code className="rounded bg-black/30 px-1.5 py-0.5 text-xs">.env.local</code>, add{" "}
              <code className="rounded bg-black/30 px-1.5 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code className="rounded bg-black/30 px-1.5 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>,
              and run the SQL migrations in <code className="rounded bg-black/30 px-1.5 py-0.5 text-xs">supabase/migrations/</code>.
            </p>
          )}
          {aiConfigured === false && (
            <p className="flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>
                <strong className="font-semibold text-amber-100">AI provider not configured ({aiProvider || "none"}):</strong>{" "}
                Set <code className="rounded bg-black/30 px-1.5 py-0.5 text-xs">GEMINI_API_KEY</code>,{" "}
                <code className="rounded bg-black/30 px-1.5 py-0.5 text-xs">OPENAI_API_KEY</code>, or{" "}
                <code className="rounded bg-black/30 px-1.5 py-0.5 text-xs">OLLAMA_BASE_URL</code> in{" "}
                <code className="rounded bg-black/30 px-1.5 py-0.5 text-xs">.env.local</code> to enable ANGEL, JUDGE, GUIDE, Market Research, and SkillProof AI assessments.
              </span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
