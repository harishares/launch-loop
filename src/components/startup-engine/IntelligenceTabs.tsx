"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  FlaskConical,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import type { RevenueModelType } from "@/lib/financial";

export function MarketResearchTab({
  workspaceId,
  research,
  competitors,
  onUpdated,
}: {
  workspaceId: string;
  research: Record<string, unknown> | null;
  competitors: Record<string, unknown>[];
  onUpdated: (res: Record<string, unknown>, comps: Record<string, unknown>[]) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [compName, setCompName] = useState("");
  const [compType, setCompType] = useState<"direct" | "indirect" | "alternative">("direct");
  const [compPricing, setCompPricing] = useState("");
  const [compGap, setCompGap] = useState("");

  const runResearch = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/startup-engine/market-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspace_id: workspaceId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Market research failed");
      onUpdated(json.marketResearch, json.competitors || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run market research");
    } finally {
      setLoading(false);
    }
  };

  const addCompetitor = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/startup-engine/market-research", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspace_id: workspaceId,
        name: compName,
        competitor_type: compType,
        pricing_model: compPricing,
        market_gap: compGap,
      }),
    });
    const json = await res.json();
    if (res.ok && json.competitor) {
      onUpdated(research || {}, [...competitors, json.competitor]);
      setCompName("");
      setCompPricing("");
      setCompGap("");
    }
  };

  const verifiedSources = (research?.verified_sources as { title: string; url: string; published_date: string }[]) || [];
  const assumptions = (research?.explicit_assumptions as string[]) || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Market Research &amp; Competitor Intelligence</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Verified external citations are explicitly separated from unverified assumptions.
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={runResearch}
          className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
          <span>{research ? "Refresh Research" : "Run Market Research"}</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {research && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="ll-card p-5 space-y-2">
            <div className="text-xs font-semibold uppercase text-emerald-400">
              Verified External Sources ({verifiedSources.length})
            </div>
            {verifiedSources.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                No external search API key configured (`TAVILY_API_KEY`). Statements below are
                classified as assumptions until externally verified.
              </p>
            ) : (
              verifiedSources.map((s, i) => (
                <div key={i} className="text-xs">
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-emerald-300 underline"
                  >
                    {s.title}
                  </a>{" "}
                  <span className="text-[var(--text-muted)]">({s.published_date})</span>
                </div>
              ))
            )}
          </div>

          <div className="ll-card p-5 space-y-2">
            <div className="text-xs font-semibold uppercase text-amber-300">
              Explicit Assumptions ({assumptions.length})
            </div>
            <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
              {assumptions.map((a, i) => (
                <li key={i}>• {a}</li>
              ))}
            </ul>
          </div>

          <div className="ll-card p-5 md:col-span-2">
            <div className="mb-2 text-xs font-semibold uppercase text-emerald-400">
              Industry, Customer &amp; TAM/SAM/SOM Notes
            </div>
            <pre className="whitespace-pre-wrap text-xs text-[var(--text-secondary)]">
              {JSON.stringify(
                {
                  industry_analysis: research.industry_analysis,
                  customer_analysis: research.customer_analysis,
                  market_opportunity: research.market_opportunity,
                },
                null,
                2
              )}
            </pre>
          </div>
        </div>
      )}

      {/* Competitor Table & Manual Add */}
      <div className="ll-card space-y-4 p-5">
        <h4 className="text-sm font-semibold">Competitor Matrix ({competitors.length})</h4>
        <form onSubmit={addCompetitor} className="grid gap-2 sm:grid-cols-5">
          <input
            type="text"
            required
            value={compName}
            onChange={(e) => setCompName(e.target.value)}
            placeholder="Competitor name"
            className="ll-input px-3 py-1.5 text-xs"
          />
          <select
            value={compType}
            onChange={(e) => setCompType(e.target.value as typeof compType)}
            className="ll-input px-3 py-1.5 text-xs"
          >
            <option value="direct">Direct</option>
            <option value="indirect">Indirect</option>
            <option value="alternative">Alternative</option>
          </select>
          <input
            type="text"
            value={compPricing}
            onChange={(e) => setCompPricing(e.target.value)}
            placeholder="Pricing model"
            className="ll-input px-3 py-1.5 text-xs"
          />
          <input
            type="text"
            value={compGap}
            onChange={(e) => setCompGap(e.target.value)}
            placeholder="Market gap"
            className="ll-input px-3 py-1.5 text-xs"
          />
          <button type="submit" className="ll-btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold">
            + Add Manually
          </button>
        </form>

        {competitors.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Pricing</th>
                  <th className="py-2 pr-3">Market Gap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {competitors.map((c, idx) => (
                  <tr key={String(c.id || idx)}>
                    <td className="py-2 pr-3 font-medium">{String(c.name)}</td>
                    <td className="py-2 pr-3 capitalize">{String(c.competitor_type)}</td>
                    <td className="py-2 pr-3 text-[var(--text-secondary)]">
                      {String(c.pricing_model || "—")}
                    </td>
                    <td className="py-2 pr-3 text-[var(--text-secondary)]">
                      {String(c.market_gap || "—")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function FinancialModelTab({
  workspaceId,
  initialModel,
  onSaved,
}: {
  workspaceId: string;
  initialModel: Record<string, unknown> | null;
  onSaved: (m: Record<string, unknown>) => void;
}) {
  const existingAssumptions = (initialModel?.assumptions as Record<string, unknown>) || {};
  const [revenueModel, setRevenueModel] = useState<RevenueModelType>(
    (existingAssumptions.revenue_model as RevenueModelType) || "subscription"
  );
  const [startupCosts, setStartupCosts] = useState(Number(existingAssumptions.startup_costs ?? 2000));
  const [fixedExp, setFixedExp] = useState(
    Number(existingAssumptions.monthly_fixed_expenses ?? 500)
  );
  const [varCost, setVarCost] = useState(Number(existingAssumptions.variable_cost_per_unit ?? 5));
  const [price, setPrice] = useState(Number(existingAssumptions.selling_price_per_unit ?? 29));
  const [units, setUnits] = useState(Number(existingAssumptions.estimated_monthly_units ?? 60));
  const [mktSpend, setMktSpend] = useState(
    Number(existingAssumptions.monthly_marketing_spend ?? 400)
  );
  const [newCust, setNewCust] = useState(Number(existingAssumptions.new_customers_per_month ?? 20));
  const [lifespan, setLifespan] = useState(
    Number(existingAssumptions.avg_customer_lifespan_months ?? 8)
  );
  const [saving, setSaving] = useState(false);

  const handleCompute = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/startup-engine/financial", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspace_id: workspaceId,
        revenue_model: revenueModel,
        startup_costs: startupCosts,
        monthly_fixed_expenses: fixedExp,
        variable_cost_per_unit: varCost,
        selling_price_per_unit: price,
        estimated_monthly_units: units,
        monthly_marketing_spend: mktSpend,
        new_customers_per_month: newCust,
        avg_customer_lifespan_months: lifespan,
      }),
    });
    const json = await res.json();
    setSaving(false);
    if (res.ok && json.financialModel) onSaved(json.financialModel);
  };

  const scenarios = initialModel?.scenarios as
    | Record<string, Record<string, number | null>>
    | undefined;

  return (
    <div className="space-y-6">
      <form onSubmit={handleCompute} className="ll-card space-y-4 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold">Financial Assumptions &amp; Scenario Engine</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              All projections are computed strictly from your visible inputs—never guarantees.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <TrendingUp size={14} />
            {saving ? "Calculating..." : "Calculate & Save Model"}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Revenue Model</label>
            <select
              value={revenueModel}
              onChange={(e) => setRevenueModel(e.target.value as RevenueModelType)}
              className="ll-input w-full px-3 py-2 text-xs"
            >
              <option value="subscription">Subscription</option>
              <option value="freemium">Freemium</option>
              <option value="commission">Commission</option>
              <option value="marketplace">Marketplace Fees</option>
              <option value="one_time">One-time Purchase</option>
              <option value="service">Service-based</option>
              <option value="licensing">Licensing</option>
              <option value="advertising">Advertising</option>
            </select>
          </div>
          <NumberField label="Initial Startup Costs ($)" value={startupCosts} onChange={setStartupCosts} />
          <NumberField label="Monthly Fixed Expenses ($)" value={fixedExp} onChange={setFixedExp} />
          <NumberField label="Variable Cost / Unit ($)" value={varCost} onChange={setVarCost} />
          <NumberField label="Selling Price / Unit ($)" value={price} onChange={setPrice} />
          <NumberField label="Est. Monthly Units / Subscribers" value={units} onChange={setUnits} />
          <NumberField label="Monthly Marketing Spend ($)" value={mktSpend} onChange={setMktSpend} />
          <NumberField label="New Customers / Month" value={newCust} onChange={setNewCust} />
          <NumberField label="Avg Lifespan (Months)" value={lifespan} onChange={setLifespan} />
        </div>
      </form>

      {scenarios && (
        <div className="grid gap-4 md:grid-cols-3">
          {(["conservative", "expected", "optimistic"] as const).map((key) => {
            const s = scenarios[key];
            return (
              <div key={key} className="ll-card space-y-2 p-5">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  {key} Scenario
                </div>
                <MetricRow label="Monthly Revenue" value={`$${s.monthly_revenue}`} />
                <MetricRow label="Monthly Expenses" value={`$${s.monthly_total_expenses}`} />
                <MetricRow label="Gross Margin" value={`${s.gross_margin_pct}%`} />
                <MetricRow label="Net Monthly Profit" value={`$${s.net_profit_monthly}`} />
                <MetricRow label="Break-even Units/mo" value={String(s.break_even_units_monthly ?? "N/A")} />
                <MetricRow label="CAC / LTV" value={`$${s.cac ?? "N/A"} / $${s.ltv}`} />
                <MetricRow label="12-Mo Cash Flow" value={`$${s.month_12_cumulative_cashflow}`} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs text-[var(--text-secondary)]">{label}</label>
      <input
        type="number"
        min={0}
        step="any"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="ll-input w-full px-3 py-2 text-xs"
      />
    </div>
  );
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-xs">
      <span className="text-[var(--text-secondary)]">{label}</span>
      <span className="font-semibold text-[var(--text-primary)]">{value}</span>
    </div>
  );
}

export function ValidationTab({
  workspaceId,
  experiments,
  onAdded,
  onUpdated,
}: {
  workspaceId: string;
  experiments: Record<string, unknown>[];
  onAdded: (e: Record<string, unknown>) => void;
  onUpdated: (e: Record<string, unknown>) => void;
}) {
  const [hypothesis, setHypothesis] = useState("");
  const [design, setDesign] = useState("");
  const [audience, setAudience] = useState("");
  const [expected, setExpected] = useState("");
  const [criteria, setCriteria] = useState("");

  const createExp = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/startup-engine/validation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspace_id: workspaceId,
        problem_hypothesis: hypothesis,
        experiment_design: design,
        target_audience: audience,
        expected_evidence: expected,
        success_criteria: criteria,
      }),
    });
    const json = await res.json();
    if (res.ok && json.experiment) {
      onAdded(json.experiment);
      setHypothesis("");
      setDesign("");
      setAudience("");
      setExpected("");
      setCriteria("");
    }
  };

  const updateStatus = async (id: string, status: string) => {
    const res = await fetch("/api/startup-engine/validation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const json = await res.json();
    if (res.ok && json.experiment) onUpdated(json.experiment);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={createExp} className="ll-card space-y-3 p-5">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          <FlaskConical size={16} className="text-emerald-400" />
          New Validation Experiment
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            minLength={5}
            value={hypothesis}
            onChange={(e) => setHypothesis(e.target.value)}
            placeholder="Problem hypothesis..."
            className="ll-input px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            placeholder="Target customer segment..."
            className="ll-input px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            minLength={5}
            value={design}
            onChange={(e) => setDesign(e.target.value)}
            placeholder="Experiment / interview method..."
            className="ll-input px-3 py-2 text-xs"
          />
          <input
            type="text"
            required
            minLength={5}
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
            placeholder="Expected evidence..."
            className="ll-input px-3 py-2 text-xs"
          />
        </div>
        <input
          type="text"
          required
          minLength={5}
          value={criteria}
          onChange={(e) => setCriteria(e.target.value)}
          placeholder="Quantitative success criteria (e.g. 6/10 clinics agree to pilot)..."
          className="ll-input w-full px-3 py-2 text-xs"
        />
        <button type="submit" className="ll-btn-primary rounded-xl px-4 py-2 text-xs">
          Create Experiment
        </button>
      </form>

      <div className="space-y-3">
        {experiments.map((exp) => (
          <div key={String(exp.id)} className="ll-card space-y-2 p-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold">{String(exp.problem_hypothesis)}</span>
              <select
                value={String(exp.status)}
                onChange={(e) => updateStatus(String(exp.id), e.target.value)}
                className="ll-input px-2.5 py-1 text-xs"
              >
                <option value="not_tested">Not tested</option>
                <option value="testing">Testing</option>
                <option value="evidence_collected">Evidence collected</option>
                <option value="validated">Validated against defined criteria</option>
                <option value="needs_further_validation">Needs further validation</option>
              </select>
            </div>
            <p className="text-[var(--text-secondary)]">
              Audience: {String(exp.target_audience)} · Success criteria: {String(exp.success_criteria)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MvpRoadmapTab({
  workspaceId,
  items,
  onBulkAdded,
  onItemAdded,
  onItemUpdated,
}: {
  workspaceId: string;
  items: Record<string, unknown>[];
  onBulkAdded: (list: Record<string, unknown>[]) => void;
  onItemAdded: (item: Record<string, unknown>) => void;
  onItemUpdated: (item: Record<string, unknown>) => void;
}) {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [horizon, setHorizon] = useState<"7_day" | "30_day" | "90_day">("7_day");
  const [tier, setTier] = useState<"essential" | "secondary" | "postponed">("essential");

  const generateAiPlan = async () => {
    setGenerating(true);
    setError(null);
    const res = await fetch("/api/startup-engine/mvp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspace_id: workspaceId, generateWithAi: true }),
    });
    const json = await res.json();
    setGenerating(false);
    if (!res.ok) setError(json.error || "Failed to generate MVP plan");
    else onBulkAdded(json.items || []);
  };

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/startup-engine/mvp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspace_id: workspaceId,
        horizon,
        feature_tier: tier,
        title,
      }),
    });
    const json = await res.json();
    if (res.ok && json.item) {
      onItemAdded(json.item);
      setTitle("");
    }
  };

  const toggleDone = async (item: Record<string, unknown>) => {
    const nextStatus = item.status === "done" ? "todo" : "done";
    const res = await fetch("/api/startup-engine/mvp", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, status: nextStatus }),
    });
    const json = await res.json();
    if (res.ok && json.item) onItemUpdated(json.item);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-semibold">7-Day / 30-Day / 90-Day MVP Execution Roadmap</h3>
        <button
          type="button"
          disabled={generating}
          onClick={generateAiPlan}
          className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
        >
          {generating ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          <span>Generate MVP Plan with AI</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={addItem} className="ll-card flex flex-wrap gap-2 p-4">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add MVP task or feature..."
          className="ll-input min-w-[200px] flex-1 px-3 py-2 text-xs"
        />
        <select
          value={horizon}
          onChange={(e) => setHorizon(e.target.value as typeof horizon)}
          className="ll-input px-3 py-2 text-xs"
        >
          <option value="7_day">7-Day Sprint</option>
          <option value="30_day">30-Day Launch</option>
          <option value="90_day">90-Day Scale</option>
        </select>
        <select
          value={tier}
          onChange={(e) => setTier(e.target.value as typeof tier)}
          className="ll-input px-3 py-2 text-xs"
        >
          <option value="essential">Essential</option>
          <option value="secondary">Secondary</option>
          <option value="postponed">Postpone</option>
        </select>
        <button type="submit" className="ll-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold">
          Add Item
        </button>
      </form>

      <div className="grid gap-4 md:grid-cols-3">
        {(["7_day", "30_day", "90_day"] as const).map((h) => (
          <div key={h} className="ll-card space-y-2.5 p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              {h.replace("_", "-")}
            </div>
            {items
              .filter((i) => i.horizon === h)
              .map((item) => (
                <label
                  key={String(item.id)}
                  className="ll-card-elevated flex cursor-pointer items-start gap-2.5 p-3 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={item.status === "done"}
                    onChange={() => toggleDone(item)}
                    className="mt-0.5 accent-emerald-400"
                  />
                  <div>
                    <div className={item.status === "done" ? "line-through opacity-60" : "font-medium"}>
                      {String(item.title)}
                    </div>
                    <span className="mt-1 inline-block rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] capitalize text-emerald-300">
                      {String(item.feature_tier)}
                    </span>
                  </div>
                </label>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReportsTab({
  workspaceId,
  reports,
  onCreated,
}: {
  workspaceId: string;
  reports: Record<string, unknown>[];
  onCreated: (r: Record<string, unknown>) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [investorPublic, setInvestorPublic] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Record<string, unknown> | null>(
    reports[0] || null
  );

  const compileReport = async () => {
    setCreating(true);
    const res = await fetch("/api/startup-engine/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspace_id: workspaceId,
        is_public_to_investors: investorPublic,
      }),
    });
    const json = await res.json();
    setCreating(false);
    if (res.ok && json.report) {
      onCreated(json.report);
      setSelectedReport(json.report);
    }
  };

  return (
    <div className="space-y-5">
      <div className="ll-card flex flex-wrap items-center justify-between gap-4 p-5">
        <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={investorPublic}
            onChange={(e) => setInvestorPublic(e.target.checked)}
            className="accent-emerald-400"
          />
          Allow verified Investors &amp; Mentors to view this compiled report
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="ll-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Printer size={14} />
            Print / Export PDF
          </button>
          <button
            type="button"
            disabled={creating}
            onClick={compileReport}
            className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <CheckCircle2 size={14} />
            {creating ? "Compiling..." : "Save Startup Report"}
          </button>
        </div>
      </div>

      {reports.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {reports.map((r) => (
            <button
              key={String(r.id)}
              type="button"
              onClick={() => setSelectedReport(r)}
              className={`rounded-xl px-3 py-1.5 text-xs ${
                selectedReport?.id === r.id ? "ll-btn-primary" : "ll-btn-secondary"
              }`}
            >
              {String(r.title)} ({new Date(String(r.created_at)).toLocaleDateString()})
            </button>
          ))}
        </div>
      )}

      {selectedReport && (
        <div className="ll-card space-y-3 p-6">
          <h3 className="text-lg font-bold">{String(selectedReport.title)}</h3>
          <p className="text-xs text-[var(--text-muted)]">
            Generated {new Date(String(selectedReport.created_at)).toLocaleString()}
          </p>
          <pre className="max-h-[540px] overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 text-xs text-[var(--text-secondary)]">
            {JSON.stringify(selectedReport.report_payload, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
