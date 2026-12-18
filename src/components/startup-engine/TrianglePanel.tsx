"use client";

import React, { useState } from "react";
import {
  Compass,
  Flame,
  Gavel,
  Loader2,
  Send,
  Sparkles,
  Triangle,
} from "lucide-react";
import type { StartupAiMode } from "@/types/launchloop";

export interface AnalysisRecord {
  id: string;
  analysis_type: string;
  structured_output: Record<string, unknown>;
  provider: string;
  model: string;
  created_at: string;
}

export interface AiConversationRecord {
  id: string;
  mode: StartupAiMode;
  ai_messages?: { id: string; role: "user" | "assistant"; content: string; created_at: string }[];
}

export function TrianglePanel({
  workspaceId,
  analyses,
  conversations,
  onAnalysisCreated,
  onMessageAppended,
}: {
  workspaceId: string;
  analyses: AnalysisRecord[];
  conversations: AiConversationRecord[];
  onAnalysisCreated: (a: AnalysisRecord) => void;
  onMessageAppended: (
    mode: StartupAiMode,
    msgs: { id: string; role: "user" | "assistant"; content: string; created_at: string }[]
  ) => void;
}) {
  const [activeMode, setActiveMode] = useState<StartupAiMode>("triangle");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const latestByType = (t: string) => analyses.find((a) => a.analysis_type === t);
  const activeAnalysis = latestByType(activeMode);
  const activeConvo = conversations.find((c) => c.mode === activeMode);
  const messages = activeConvo?.ai_messages || [];

  const runAnalysis = async (mode: StartupAiMode) => {
    setRunning(true);
    setError(null);
    try {
      const res = await fetch("/api/startup-engine/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspace_id: workspaceId, mode }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Analysis failed");
      onAnalysisCreated(json.analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete AI analysis");
    } finally {
      setRunning(false);
    }
  };

  const sendFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    setChatLoading(true);
    setError(null);
    const optimisticUser = {
      id: `u-${Date.now()}`,
      role: "user" as const,
      content: text,
      created_at: new Date().toISOString(),
    };
    onMessageAppended(activeMode, [optimisticUser]);
    setChatInput("");

    try {
      const res = await fetch("/api/startup-engine/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspace_id: workspaceId, mode: activeMode, message: text }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Chat failed");
      if (json.reply) onMessageAppended(activeMode, [json.reply]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Follow-up request failed");
    } finally {
      setChatLoading(false);
    }
  };

  const modeMeta: Record<
    StartupAiMode,
    { label: string; subtitle: string; colorClass: string; icon: React.ElementType }
  > = {
    angel: {
      label: "ANGEL",
      subtitle: "Opportunity Finder",
      colorClass: "border-emerald-400/50 bg-emerald-500/15 text-emerald-300",
      icon: Sparkles,
    },
    judge: {
      label: "JUDGE",
      subtitle: "Brutally Honest Evaluator",
      colorClass: "border-rose-400/50 bg-rose-500/15 text-rose-300",
      icon: Gavel,
    },
    guide: {
      label: "GUIDE",
      subtitle: "Execution Strategist",
      colorClass: "border-sky-400/50 bg-sky-500/15 text-sky-300",
      icon: Compass,
    },
    triangle: {
      label: "TRIANGLE ANALYSIS",
      subtitle: "Combined 3-Mode Synthesis",
      colorClass: "border-amber-400/50 bg-amber-500/15 text-amber-200",
      icon: Triangle,
    },
  };

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(["angel", "judge", "guide", "triangle"] as const).map((m) => {
          const meta = modeMeta[m];
          const Icon = meta.icon;
          const active = activeMode === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => setActiveMode(m)}
              className={`rounded-2xl border p-4 text-left transition ${
                active
                  ? meta.colorClass
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-emerald)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-wider">{meta.label}</span>
                <Icon size={16} />
              </div>
              <div className="mt-1 text-xs opacity-80">{meta.subtitle}</div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="text-xs text-[var(--text-secondary)]">
          AI outputs are advisory decision support grounded in your workspace context—never a
          guarantee of commercial success.
        </div>
        <button
          type="button"
          disabled={running}
          onClick={() => runAnalysis(activeMode)}
          className="ll-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs"
        >
          {running ? <Loader2 size={14} className="animate-spin" /> : <Flame size={14} />}
          <span>
            {activeAnalysis ? `Re-run ${modeMeta[activeMode].label}` : `Run ${modeMeta[activeMode].label}`}
          </span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Structured Output View */}
      {!activeAnalysis ? (
        <div className="ll-card p-8 text-center text-sm text-[var(--text-secondary)]">
          No saved <strong>{modeMeta[activeMode].label}</strong> analysis for this workspace yet.
          Click &ldquo;Run {modeMeta[activeMode].label}&rdquo; above to generate and persist one.
        </div>
      ) : activeMode === "triangle" ? (
        <TriangleComparisonView data={activeAnalysis.structured_output} />
      ) : (
        <SingleModeView mode={activeMode} data={activeAnalysis.structured_output} />
      )}

      {/* Persistent Follow-Up Chat */}
      <div className="ll-card p-5">
        <h3 className="text-sm font-semibold">
          Follow-up Q&amp;A with {modeMeta[activeMode].label} (Shared Startup Context)
        </h3>
        <div className="mt-3 max-h-72 space-y-2.5 overflow-y-auto">
          {messages.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              Ask a follow-up question to challenge assumptions, drill into pricing, or refine your
              MVP in {modeMeta[activeMode].label} mode.
            </p>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl border p-3 text-xs leading-relaxed ${
                  m.role === "user"
                    ? "ml-8 border-emerald-500/30 bg-emerald-500/10"
                    : "mr-8 border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]"
                }`}
              >
                <div className="mb-1 text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                  {m.role === "user" ? "Founder" : modeMeta[activeMode].label}
                </div>
                <p className="whitespace-pre-wrap">{m.content}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={sendFollowUp} className="mt-3 flex gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder={`Ask ${modeMeta[activeMode].label} a follow-up question...`}
            className="ll-input flex-1 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={chatLoading}
            className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            {chatLoading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}

function renderList(items: unknown) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
      {items.map((item, idx) => (
        <li key={idx} className="flex gap-2">
          <span className="text-emerald-400">•</span>
          <span>{typeof item === "string" ? item : JSON.stringify(item)}</span>
        </li>
      ))}
    </ul>
  );
}

function SingleModeView({
  mode,
  data,
}: {
  mode: Exclude<StartupAiMode, "triangle">;
  data: Record<string, unknown>;
}) {
  return (
    <div className="ll-card space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold uppercase tracking-wide">{mode} Assessment</h3>
        {"opportunity_score" in data && (
          <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
            Opportunity Score: {String(data.opportunity_score)}/100
          </span>
        )}
        {"viability_score" in data && (
          <span className="rounded-full bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-300">
            JUDGE Viability Score: {String(data.viability_score)}/100
          </span>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {Object.entries(data).map(([key, val]) => {
          if (key === "opportunity_score" || key === "viability_score") return null;
          return (
            <div key={key} className="ll-card-elevated space-y-2 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                {key.replace(/_/g, " ")}
              </div>
              {Array.isArray(val) ? (
                renderList(val)
              ) : typeof val === "object" && val !== null ? (
                <pre className="whitespace-pre-wrap text-xs text-[var(--text-secondary)]">
                  {JSON.stringify(val, null, 2)}
                </pre>
              ) : (
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {String(val)}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TriangleComparisonView({ data }: { data: Record<string, unknown> }) {
  const angel = (data.angel as Record<string, unknown>) || {};
  const judge = (data.judge as Record<string, unknown>) || {};
  const guide = (data.guide as Record<string, unknown>) || {};

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="ll-card border-emerald-500/30 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-400">ANGEL — OPPORTUNITIES</span>
            {angel.opportunity_score !== undefined && (
              <span className="text-xs font-bold text-emerald-300">
                {String(angel.opportunity_score)}/100
              </span>
            )}
          </div>
          <p className="text-xs font-medium">{String(angel.headline_thesis || "")}</p>
          {renderList(angel.strongest_parts)}
          <div className="text-[11px] font-semibold text-emerald-400">Market Opportunities</div>
          {renderList(angel.market_opportunities)}
        </div>

        <div className="ll-card border-rose-500/30 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-400">JUDGE — CRITICAL RISKS</span>
            {judge.viability_score !== undefined && (
              <span className="text-xs font-bold text-rose-300">
                {String(judge.viability_score)}/100
              </span>
            )}
          </div>
          <p className="text-xs font-medium">{String(judge.verdict_summary || "")}</p>
          {renderList(judge.critical_weaknesses)}
          <div className="text-[11px] font-semibold text-rose-400">Hard Questions</div>
          {renderList(judge.hard_questions)}
        </div>

        <div className="ll-card border-sky-500/30 p-5 space-y-3">
          <div className="text-xs font-bold text-sky-400">GUIDE — ACTION PLAN</div>
          <p className="text-xs font-medium">{String(guide.strategic_direction || "")}</p>
          {renderList(guide.how_to_fix_weaknesses)}
          <div className="text-[11px] font-semibold text-sky-400">First 100 Customers</div>
          {renderList(guide.first_100_customers_plan)}
        </div>
      </div>
    </div>
  );
}
