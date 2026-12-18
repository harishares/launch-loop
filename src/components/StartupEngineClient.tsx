"use client";

import React, { useEffect, useState } from "react";
import {
  Box,
  Compass,
  FileText,
  FlaskConical,
  Globe,
  Loader2,
  Plus,
  Rocket,
  Triangle,
  TrendingUp,
} from "lucide-react";
import {
  TrianglePanel,
  type AiConversationRecord,
  type AnalysisRecord,
} from "@/components/startup-engine/TrianglePanel";
import {
  FinancialModelTab,
  MarketResearchTab,
  MvpRoadmapTab,
  ReportsTab,
  ValidationTab,
} from "@/components/startup-engine/IntelligenceTabs";
import type { StartupAiMode, StartupWorkspace } from "@/types/launchloop";

export function StartupEngineClient({
  initialWorkspaces,
  initialWorkspaceId,
}: {
  initialWorkspaces: StartupWorkspace[];
  initialWorkspaceId?: string;
}) {
  const [workspaces, setWorkspaces] = useState(initialWorkspaces);
  const [activeId, setActiveId] = useState(
    initialWorkspaceId || initialWorkspaces[0]?.id || ""
  );
  const [showNew, setShowNew] = useState(initialWorkspaces.length === 0);
  const [tab, setTab] = useState<
    "triangle" | "research" | "product" | "financial" | "validation" | "mvp" | "reports"
  >("triangle");

  // Active workspace data
  const [loadingWs, setLoadingWs] = useState(false);
  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([]);
  const [conversations, setConversations] = useState<AiConversationRecord[]>([]);
  const [research, setResearch] = useState<Record<string, unknown> | null>(null);
  const [competitors, setCompetitors] = useState<Record<string, unknown>[]>([]);
  const [financialModel, setFinancialModel] = useState<Record<string, unknown> | null>(null);
  const [experiments, setExperiments] = useState<Record<string, unknown>[]>([]);
  const [roadmapItems, setRoadmapItems] = useState<Record<string, unknown>[]>([]);
  const [reports, setReports] = useState<Record<string, unknown>[]>([]);

  // Product evaluation state
  const [runningProdEval, setRunningProdEval] = useState(false);
  const [prodEvalErr, setProdEvalErr] = useState<string | null>(null);

  // New workspace fields
  const [name, setName] = useState("");
  const [productType, setProductType] = useState<StartupWorkspace["product_type"]>("saas");
  const [ideaSummary, setIdeaSummary] = useState("");
  const [problem, setProblem] = useState("");
  const [solution, setSolution] = useState("");
  const [targetCustomer, setTargetCustomer] = useState("");
  const [businessModel, setBusinessModel] = useState("");
  const [creating, setCreating] = useState(false);
  const [createErr, setCreateErr] = useState<string | null>(null);

  useEffect(() => {
    if (!activeId) return;
    setLoadingWs(true);
    fetch(`/api/startup-engine/workspaces/${encodeURIComponent(activeId)}`)
      .then((r) => r.json())
      .then((j) => {
        setAnalyses(j.analyses || []);
        setConversations(j.conversations || []);
        setResearch(j.marketResearch || null);
        setCompetitors(j.competitors || []);
        setFinancialModel(j.financialModel || null);
        setExperiments(j.validationExperiments || []);
        setRoadmapItems(j.roadmapItems || []);
        setReports(j.reports || []);
      })
      .finally(() => setLoadingWs(false));
  }, [activeId]);

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateErr(null);
    const res = await fetch("/api/startup-engine/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        product_type: productType,
        idea_summary: ideaSummary,
        problem,
        solution,
        target_customer: targetCustomer,
        business_model: businessModel,
      }),
    });
    const json = await res.json();
    setCreating(false);
    if (!res.ok) {
      setCreateErr(json.error || "Could not create workspace");
      return;
    }
    setWorkspaces((prev) => [json.workspace, ...prev]);
    setActiveId(json.workspace.id);
    setShowNew(false);
    setName("");
    setIdeaSummary("");
    setProblem("");
    setSolution("");
  };

  const runProductEvaluation = async () => {
    if (!activeId) return;
    setRunningProdEval(true);
    setProdEvalErr(null);
    const res = await fetch("/api/startup-engine/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspace_id: activeId, mode: "product_evaluation" }),
    });
    const json = await res.json();
    setRunningProdEval(false);
    if (!res.ok) setProdEvalErr(json.error || "Evaluation failed");
    else if (json.analysis) setAnalyses((prev) => [json.analysis, ...prev]);
  };

  const latestProductEval = analyses.find((a) => a.analysis_type === "product_evaluation");
  const activeWorkspace = workspaces.find((w) => w.id === activeId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Startup Engine</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Persistent startup intelligence powered by ANGEL, JUDGE, GUIDE, Market Research,
            Financials, Validation &amp; MVP Roadmaps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {workspaces.length > 0 && (
            <select
              value={activeId}
              onChange={(e) => setActiveId(e.target.value)}
              className="ll-input px-3 py-2 text-xs font-semibold"
            >
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.product_type})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Plus size={14} />
            New Analysis Workspace
          </button>
        </div>
      </div>

      {showNew && (
        <form onSubmit={handleCreateWorkspace} className="ll-card space-y-4 p-6">
          <h2 className="text-base font-semibold">Create Persistent Startup Workspace</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Startup or Product Name"
              className="ll-input px-3 py-2 text-sm"
            />
            <select
              value={productType}
              onChange={(e) => setProductType(e.target.value as StartupWorkspace["product_type"])}
              className="ll-input px-3 py-2 text-sm"
            >
              <option value="saas">SaaS Platform</option>
              <option value="mobile_app">Mobile Application</option>
              <option value="website">Website / Web App</option>
              <option value="digital_product">Digital Product</option>
              <option value="physical_product">Physical Product</option>
              <option value="service">Service Business</option>
              <option value="business_model">Business Model</option>
              <option value="early_startup">Early-stage Startup</option>
            </select>
          </div>
          <textarea
            required
            minLength={10}
            rows={2}
            value={ideaSummary}
            onChange={(e) => setIdeaSummary(e.target.value)}
            placeholder="Describe the startup idea, product, or business..."
            className="ll-input w-full px-3 py-2 text-sm"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <textarea
              rows={2}
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              placeholder="Core customer problem..."
              className="ll-input px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              value={solution}
              onChange={(e) => setSolution(e.target.value)}
              placeholder="Proposed solution..."
              className="ll-input px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={targetCustomer}
              onChange={(e) => setTargetCustomer(e.target.value)}
              placeholder="Target customer segment"
              className="ll-input px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={businessModel}
              onChange={(e) => setBusinessModel(e.target.value)}
              placeholder="Revenue / business model"
              className="ll-input px-3 py-2 text-sm"
            />
          </div>
          {createErr && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              {createErr}
            </div>
          )}
          <div className="flex justify-end gap-2">
            {workspaces.length > 0 && (
              <button
                type="button"
                onClick={() => setShowNew(false)}
                className="ll-btn-secondary rounded-xl px-4 py-2 text-xs"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={creating}
              className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs"
            >
              {creating && <Loader2 size={14} className="animate-spin" />}
              Create Workspace
            </button>
          </div>
        </form>
      )}

      {!activeWorkspace ? null : (
        <>
          <div className="ll-card flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold">{activeWorkspace.name}</span>
                <span className="rounded-full border border-[var(--border-emerald)] bg-emerald-500/10 px-2 py-0.5 text-[10px] uppercase text-emerald-300">
                  {activeWorkspace.product_type.replace("_", " ")}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {activeWorkspace.idea_summary}
              </p>
            </div>
          </div>

          <div className="no-print flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
            {[
              { id: "triangle", label: "ANGEL / JUDGE / GUIDE", icon: Triangle },
              { id: "research", label: "Market Research", icon: Globe },
              { id: "product", label: "Product Evaluation", icon: Box },
              { id: "financial", label: "Financial Model", icon: TrendingUp },
              { id: "validation", label: "Validation", icon: FlaskConical },
              { id: "mvp", label: "MVP Roadmap", icon: Rocket },
              { id: "reports", label: "Reports & PDF", icon: FileText },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  tab === item.id ? "ll-btn-primary" : "ll-btn-secondary"
                }`}
              >
                <item.icon size={14} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {loadingWs ? (
            <div className="flex items-center justify-center py-12 text-xs text-[var(--text-secondary)]">
              <Loader2 size={16} className="mr-2 animate-spin text-emerald-400" />
              Loading workspace...
            </div>
          ) : (
            <>
              {tab === "triangle" && (
                <TrianglePanel
                  workspaceId={activeWorkspace.id}
                  analyses={analyses}
                  conversations={conversations}
                  onAnalysisCreated={(a) => setAnalyses((prev) => [a, ...prev])}
                  onMessageAppended={(mode: StartupAiMode, msgs) =>
                    setConversations((prev) => {
                      const existing = prev.find((c) => c.mode === mode);
                      if (existing) {
                        return prev.map((c) =>
                          c.mode === mode
                            ? { ...c, ai_messages: [...(c.ai_messages || []), ...msgs] }
                            : c
                        );
                      }
                      return [...prev, { id: `c-${mode}`, mode, ai_messages: msgs }];
                    })
                  }
                />
              )}

              {tab === "research" && (
                <MarketResearchTab
                  workspaceId={activeWorkspace.id}
                  research={research}
                  competitors={competitors}
                  onUpdated={(res, comps) => {
                    setResearch(res);
                    setCompetitors(comps);
                  }}
                />
              )}

              {tab === "product" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-semibold">Product &amp; Service Evaluation</h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Tailored analysis for physical products, digital products, or services.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={runningProdEval}
                      onClick={runProductEvaluation}
                      className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                    >
                      {runningProdEval ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Compass size={14} />
                      )}
                      Run Product Evaluation
                    </button>
                  </div>
                  {prodEvalErr && (
                    <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                      {prodEvalErr}
                    </div>
                  )}
                  {latestProductEval ? (
                    <div className="ll-card p-5">
                      <pre className="whitespace-pre-wrap text-xs text-[var(--text-secondary)]">
                        {JSON.stringify(latestProductEval.structured_output, null, 2)}
                      </pre>
                    </div>
                  ) : (
                    <div className="ll-card p-8 text-center text-xs text-[var(--text-secondary)]">
                      Click &ldquo;Run Product Evaluation&rdquo; to evaluate problem-solution fit,
                      delivery/tech requirements, pricing, and retention.
                    </div>
                  )}
                </div>
              )}

              {tab === "financial" && (
                <FinancialModelTab
                  workspaceId={activeWorkspace.id}
                  initialModel={financialModel}
                  onSaved={setFinancialModel}
                />
              )}

              {tab === "validation" && (
                <ValidationTab
                  workspaceId={activeWorkspace.id}
                  experiments={experiments}
                  onAdded={(e) => setExperiments((prev) => [e, ...prev])}
                  onUpdated={(e) =>
                    setExperiments((prev) => prev.map((x) => (x.id === e.id ? e : x)))
                  }
                />
              )}

              {tab === "mvp" && (
                <MvpRoadmapTab
                  workspaceId={activeWorkspace.id}
                  items={roadmapItems}
                  onBulkAdded={(list) => setRoadmapItems((prev) => [...prev, ...list])}
                  onItemAdded={(item) => setRoadmapItems((prev) => [...prev, item])}
                  onItemUpdated={(item) =>
                    setRoadmapItems((prev) => prev.map((x) => (x.id === item.id ? item : x)))
                  }
                />
              )}

              {tab === "reports" && (
                <ReportsTab
                  workspaceId={activeWorkspace.id}
                  reports={reports}
                  onCreated={(r) => setReports((prev) => [r, ...prev])}
                />
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
