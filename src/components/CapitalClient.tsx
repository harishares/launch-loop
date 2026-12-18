"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  BadgeIndianRupee,
  CheckCircle2,
  Coins,
  Flame,
  Landmark,
  Loader2,
  Lock,
  PieChart,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import { COMPLIANCE_CHECKLIST_KEYS } from "@/lib/compliance";
import type { CapitalListing } from "@/types/capital";

type CapitalTab =
  | "discover"
  | "high_tier"
  | "community"
  | "equity"
  | "profit_sharing"
  | "my_investments"
  | "ownership"
  | "founder_funding";

interface CommitmentRow {
  id: string;
  listing_id: string;
  investor_tier: "high_tier" | "mid_tier_community";
  investment_model: "equity" | "profit_sharing";
  amount_inr: number;
  proposed_terms: string | null;
  commitment_stage: string;
  is_legally_completed: boolean;
  created_at: string;
  capital_listings?: {
    business_name: string;
    industry: string;
    compliance_status: string;
  } | null;
}

interface OwnershipRow {
  id: string;
  listing_id: string;
  record_type: "equity" | "profit_sharing";
  ownership_pct: number | null;
  profit_share_pct: number | null;
  principal_inr: number;
  status: string;
  capital_listings?: { business_name: string; industry: string } | null;
}

interface TransferRow {
  id: string;
  ownership_record_id: string;
  transfer_pct: number;
  asking_amount_inr: number;
  status: string;
}

export function CapitalClient({
  initialListings,
  initialCommitments,
  initialOwnership,
  initialTransfers,
  currentUserId,
  initialTab = "discover",
}: {
  initialListings: CapitalListing[];
  initialCommitments: CommitmentRow[];
  initialOwnership: OwnershipRow[];
  initialTransfers: TransferRow[];
  currentUserId: string;
  initialTab?: string;
}) {
  const validTabs: CapitalTab[] = [
    "discover",
    "high_tier",
    "community",
    "equity",
    "profit_sharing",
    "my_investments",
    "ownership",
    "founder_funding",
  ];
  const [tab, setTab] = useState<CapitalTab>(
    validTabs.includes(initialTab as CapitalTab) ? (initialTab as CapitalTab) : "discover"
  );

  const [listings, setListings] = useState(initialListings);
  const [commitments, setCommitments] = useState(initialCommitments);
  const [ownership] = useState(initialOwnership);
  const [transfers, setTransfers] = useState(initialTransfers);

  // Express interest modal
  const [interestTarget, setInterestTarget] = useState<CapitalListing | null>(null);
  const [tier, setTier] = useState<"high_tier" | "mid_tier_community">("mid_tier_community");
  const [model, setModel] = useState<"equity" | "profit_sharing">("equity");
  const [amountInr, setAmountInr] = useState(1000);
  const [terms, setTerms] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Create listing form (Founder Funding)
  const [bizName, setBizName] = useState("");
  const [industry, setIndustry] = useState("Technology");
  const [summary, setSummary] = useState("");
  const [invCategory, setInvCategory] = useState<"high_tier" | "community" | "both">("both");
  const [invModel, setInvModel] = useState<"equity" | "profit_sharing" | "both">("both");
  const [targetAmt, setTargetAmt] = useState(500000);
  const [minContrib, setMinContrib] = useState(500);
  const [creating, setCreating] = useState(false);

  // AI Insights modal/panel
  const [aiInsights, setAiInsights] = useState<Record<string, unknown> | null>(null);
  const [aiTargetName, setAiTargetName] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  // Transfer request
  const [transferRecId, setTransferRecId] = useState("");
  const [transferPct, setTransferPct] = useState(1);
  const [transferAsk, setTransferAsk] = useState(10000);

  const capitalReadyListings = listings.filter(
    (l) => l.is_capital_active && l.compliance_status === "capital_ready"
  );
  const myListings = listings.filter((l) => l.owner_id === currentUserId);

  const filteredListings = capitalReadyListings.filter((l) => {
    if (tab === "high_tier") return l.investor_category === "high_tier" || l.investor_category === "both";
    if (tab === "community") return l.investor_category === "community" || l.investor_category === "both";
    if (tab === "equity") return l.investment_model === "equity" || l.investment_model === "both";
    if (tab === "profit_sharing")
      return l.investment_model === "profit_sharing" || l.investment_model === "both";
    return true;
  });

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    const res = await fetch("/api/capital/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        business_name: bizName,
        industry,
        summary,
        investor_category: invCategory,
        investment_model: invModel,
        target_amount_inr: targetAmt,
        min_contribution_inr: minContrib,
      }),
    });
    const json = await res.json();
    setCreating(false);
    if (!res.ok) {
      setError(json.error || "Could not create listing");
      return;
    }
    setListings((prev) => [json.listing, ...prev]);
    setBizName("");
    setSummary("");
    setNotice(
      "Business added in PRE-LAUNCH STATUS. Complete and submit compliance requirements before entering LaunchLoop Capital."
    );
  };

  const submitForCompliance = async (listingId: string) => {
    const res = await fetch("/api/capital/listings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: listingId, compliance_status: "submitted" }),
    });
    const json = await res.json();
    if (res.ok && json.listing) {
      setListings((prev) => prev.map((l) => (l.id === listingId ? json.listing : l)));
      setNotice("Listing submitted for mandatory compliance review.");
    }
  };

  const handleExpressInterest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interestTarget) return;
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/capital/commitments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listing_id: interestTarget.id,
        investor_tier: tier,
        investment_model: model,
        amount_inr: amountInr,
        proposed_terms: terms || undefined,
      }),
    });
    const json = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setError(json.error || "Could not submit interest");
      return;
    }
    setCommitments((prev) => [
      {
        ...json.commitment,
        capital_listings: {
          business_name: interestTarget.business_name,
          industry: interestTarget.industry,
          compliance_status: interestTarget.compliance_status,
        },
      },
      ...prev,
    ]);
    setInterestTarget(null);
    setTerms("");
    setNotice(
      "Proposed investment interest recorded. Regulated payment execution remains disabled until legal authorization."
    );
  };

  const runAiOnListing = async (l: CapitalListing) => {
    setAiLoading(true);
    setAiTargetName(l.business_name);
    setError(null);
    const res = await fetch("/api/capital/ai-insights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ context_type: "capital_listing", context_id: l.id, mode: "triangle" }),
    });
    const json = await res.json();
    setAiLoading(false);
    if (!res.ok) setError(json.error || "AI analysis failed");
    else setAiInsights(json.insights);
  };

  const submitTransferRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferRecId) return;
    const res = await fetch("/api/capital/ownership", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ownership_record_id: transferRecId,
        transfer_pct: transferPct,
        asking_amount_inr: transferAsk,
      }),
    });
    const json = await res.json();
    if (res.ok && json.transferRequest) {
      setTransfers((prev) => [json.transferRequest, ...prev]);
      setTransferRecId("");
      setNotice("Permitted ownership transfer request submitted for review.");
    }
  };

  const proposedCommitments = commitments.filter((c) => !c.is_legally_completed);
  const completedCommitments = commitments.filter((c) => c.is_legally_completed);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">LaunchLoop Capital</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Compliance-gated High-Tier &amp; Community investment discovery across Equity and
            Profit-Sharing models.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTab("founder_funding")}
          className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
        >
          <Plus size={14} />
          Founder Funding &amp; Compliance
        </button>
      </div>

      {/* Mandatory Regulatory Safeguard Banner */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
        <Lock size={14} className="mr-1.5 inline text-amber-400" />
        <strong>Mandatory Compliance &amp; Transaction Safeguard:</strong> Only businesses with
        verified <em>Capital Ready</em> compliance clearance can be discovered for investment.
        Direct payment execution is disabled pending legal authorization—LaunchLoop never guarantees
        returns or share liquidity.
      </div>

      {/* Navigation Tabs matching LaunchLoop Capital */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
        {[
          { id: "discover", label: "Discover Businesses", icon: Landmark },
          { id: "high_tier", label: "High-Tier Investment", icon: BadgeIndianRupee },
          { id: "community", label: "Community Investment", icon: Users },
          { id: "equity", label: "Equity Opportunities", icon: PieChart },
          { id: "profit_sharing", label: "Profit-Sharing", icon: Coins },
          { id: "my_investments", label: `My Investments (${commitments.length})`, icon: ShieldCheck },
          { id: "ownership", label: `Ownership Records (${ownership.length})`, icon: ArrowRightLeft },
          { id: "founder_funding", label: `My Business Funding (${myListings.length})`, icon: Plus },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as CapitalTab)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              tab === item.id ? "ll-btn-primary" : "ll-btn-secondary"
            }`}
          >
            <item.icon size={13} />
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={14} />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Discovery Views */}
      {["discover", "high_tier", "community", "equity", "profit_sharing"].includes(tab) && (
        <>
          {filteredListings.length === 0 ? (
            <div className="ll-card p-10 text-center">
              <p className="text-sm font-semibold">No Capital-Ready businesses in this category yet.</p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Businesses in Pre-Launch or Document Review remain hidden from investment activation
                until all applicable compliance checks are approved.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredListings.map((l) => (
                <div key={l.id} className="ll-card flex flex-col justify-between p-6">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-semibold">{l.business_name}</h3>
                        <div className="text-xs text-[var(--text-muted)]">
                          {l.industry} · {l.investor_category.replace("_", " ")} ·{" "}
                          {l.investment_model.replace("_", " ")}
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                        Capital Ready
                      </span>
                    </div>

                    <p className="mt-3 text-sm text-[var(--text-secondary)]">{l.summary}</p>

                    <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                      <div className="ll-card-elevated p-2.5">
                        <div className="text-[var(--text-muted)]">Target Raise</div>
                        <div className="font-semibold">₹{Number(l.target_amount_inr).toLocaleString()}</div>
                      </div>
                      <div className="ll-card-elevated p-2.5">
                        <div className="text-[var(--text-muted)]">Min Contribution</div>
                        <div className="font-semibold">₹{Number(l.min_contribution_inr).toLocaleString()}</div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={() => runAiOnListing(l)}
                      className="ll-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs"
                    >
                      <Flame size={13} className="text-emerald-400" />
                      ANGEL / JUDGE / GUIDE
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setInterestTarget(l);
                        setAmountInr(Number(l.min_contribution_inr || 500));
                        setTier(
                          l.investor_category === "high_tier"
                            ? "high_tier"
                            : "mid_tier_community"
                        );
                        setModel(
                          l.investment_model === "profit_sharing" ? "profit_sharing" : "equity"
                        );
                      }}
                      className="ll-btn-primary rounded-xl px-4 py-1.5 text-xs"
                    >
                      Express Interest / Propose Terms
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* My Investments (Proposed vs Legally Completed clearly separated) */}
      {tab === "my_investments" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="ll-card space-y-3 p-5">
            <h2 className="text-base font-semibold">
              Proposed Investments &amp; Interests ({proposedCommitments.length})
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Non-binding investment interests and negotiated term proposals.
            </p>
            {proposedCommitments.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                No proposed investments yet.
              </p>
            ) : (
              proposedCommitments.map((c) => (
                <div key={c.id} className="ll-card-elevated space-y-1 p-3.5 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{c.capital_listings?.business_name || "Business"}</span>
                    <span className="text-amber-300">₹{Number(c.amount_inr).toLocaleString()}</span>
                  </div>
                  <div className="text-[var(--text-secondary)]">
                    {c.investment_model.replace("_", " ")} · {c.investor_tier.replace(/_/g, " ")} ·{" "}
                    Stage: {c.commitment_stage}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="ll-card space-y-3 p-5">
            <h2 className="text-base font-semibold">
              Legally Completed Investments ({completedCommitments.length})
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Executed only after legal agreements and authorized payment rails are established.
            </p>
            {completedCommitments.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                No legally completed investments yet. Regulated transactions are currently disabled.
              </p>
            ) : (
              completedCommitments.map((c) => (
                <div key={c.id} className="ll-card-elevated p-3.5 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{c.capital_listings?.business_name || "Business"}</span>
                    <span className="text-emerald-300">₹{Number(c.amount_inr).toLocaleString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Ownership Records & Permitted Transfers */}
      {tab === "ownership" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="ll-card space-y-3 p-5 lg:col-span-7">
            <h2 className="text-base font-semibold">
              Equity &amp; Profit-Sharing Ownership Records ({ownership.length})
            </h2>
            {ownership.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                No ownership or profit-sharing records issued yet.
              </p>
            ) : (
              ownership.map((r) => (
                <div key={r.id} className="ll-card-elevated flex justify-between p-3.5 text-xs">
                  <div>
                    <div className="font-semibold">{r.capital_listings?.business_name || "Business"}</div>
                    <div className="text-[var(--text-secondary)]">
                      {r.record_type.replace("_", " ")} ·{" "}
                      {r.ownership_pct ? `${r.ownership_pct}% equity` : `${r.profit_share_pct}% profit share`}
                    </div>
                  </div>
                  <span className="capitalize text-emerald-400">{r.status}</span>
                </div>
              ))
            )}
          </div>

          <form onSubmit={submitTransferRequest} className="ll-card space-y-3 p-5 lg:col-span-5">
            <h2 className="text-base font-semibold">Permitted Exit / Transfer Request</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Liquidity is never guaranteed; transfers require founder and compliance approval.
            </p>
            <select
              value={transferRecId}
              onChange={(e) => setTransferRecId(e.target.value)}
              className="ll-input w-full px-3 py-2 text-xs"
            >
              <option value="">Select ownership record...</option>
              {ownership.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.capital_listings?.business_name} ({r.record_type})
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.01"
                value={transferPct}
                onChange={(e) => setTransferPct(Number(e.target.value))}
                placeholder="Transfer %"
                className="ll-input px-3 py-2 text-xs"
              />
              <input
                type="number"
                value={transferAsk}
                onChange={(e) => setTransferAsk(Number(e.target.value))}
                placeholder="Asking ₹ INR"
                className="ll-input px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={!transferRecId}
              className="ll-btn-secondary w-full rounded-xl px-4 py-2 text-xs font-semibold"
            >
              Submit Transfer Request
            </button>
            {transfers.length > 0 && (
              <div className="space-y-1.5 pt-2 text-xs">
                {transfers.map((t) => (
                  <div key={t.id} className="flex justify-between text-[var(--text-secondary)]">
                    <span>{t.transfer_pct}% @ ₹{t.asking_amount_inr}</span>
                    <span className="capitalize text-amber-300">{t.status}</span>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}

      {/* Founder Funding & Compliance Submission */}
      {tab === "founder_funding" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleCreateListing} className="ll-card space-y-3 p-6 lg:col-span-5">
            <h2 className="text-base font-semibold">Apply for LaunchLoop Capital</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Starts in <strong>PRE-LAUNCH STATUS</strong> until mandatory compliance checks pass.
            </p>
            <input
              type="text"
              required
              value={bizName}
              onChange={(e) => setBizName(e.target.value)}
              placeholder="Registered Business Name"
              className="ll-input w-full px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="Industry"
              className="ll-input w-full px-3 py-2 text-xs"
            />
            <textarea
              required
              minLength={10}
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Business & use-of-funds summary..."
              className="ll-input w-full px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={invCategory}
                onChange={(e) => setInvCategory(e.target.value as typeof invCategory)}
                className="ll-input px-3 py-2 text-xs"
              >
                <option value="both">High-Tier &amp; Community</option>
                <option value="high_tier">High-Tier Only</option>
                <option value="community">Community Only</option>
              </select>
              <select
                value={invModel}
                onChange={(e) => setInvModel(e.target.value as typeof invModel)}
                className="ll-input px-3 py-2 text-xs"
              >
                <option value="both">Equity &amp; Profit-Sharing</option>
                <option value="equity">Equity Only</option>
                <option value="profit_sharing">Profit-Sharing Only</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1000}
                value={targetAmt}
                onChange={(e) => setTargetAmt(Number(e.target.value))}
                placeholder="Target ₹ INR"
                className="ll-input px-3 py-2 text-xs"
              />
              <input
                type="number"
                min={100}
                value={minContrib}
                onChange={(e) => setMinContrib(Number(e.target.value))}
                placeholder="Min ₹ (e.g. 500)"
                className="ll-input px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={creating}
              className="ll-btn-primary w-full rounded-xl px-4 py-2 text-xs"
            >
              {creating ? "Creating..." : "Create Pre-Launch Capital Profile"}
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            {myListings.length === 0 ? (
              <div className="ll-card p-8 text-center text-xs text-[var(--text-muted)]">
                You have not created any Capital listings yet.
              </div>
            ) : (
              myListings.map((l) => (
                <div key={l.id} className="ll-card space-y-3 p-5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-base font-semibold">{l.business_name}</div>
                      <div className="text-[var(--text-muted)]">
                        Status:{" "}
                        <strong className="uppercase text-amber-300">
                          {l.compliance_status.replace(/_/g, " ")}
                        </strong>{" "}
                        · Capital Active: {l.is_capital_active ? "Yes" : "No (Pre-Launch)"}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => runAiOnListing(l)}
                        className="ll-btn-secondary inline-flex items-center gap-1 rounded-xl px-3 py-1.5"
                      >
                        <Flame size={13} className="text-emerald-400" />
                        AI Check
                      </button>
                      {["pre_launch", "draft"].includes(l.compliance_status) && (
                        <button
                          type="button"
                          onClick={() => submitForCompliance(l.id)}
                          className="ll-btn-primary rounded-xl px-3 py-1.5"
                        >
                          Submit for Compliance Review
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {COMPLIANCE_CHECKLIST_KEYS.map((item) => {
                      const ok = Boolean(l.compliance_checklist?.[item.key]);
                      return (
                        <div
                          key={item.key}
                          className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1.5"
                        >
                          <CheckCircle2
                            size={13}
                            className={ok ? "text-emerald-400" : "text-[var(--text-muted)]"}
                          />
                          <span className={ok ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"}>
                            {item.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* AI Insights Drawer */}
      {aiInsights && (
        <div className="ll-card space-y-3 p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">
              ANGEL • JUDGE • GUIDE Analysis — {aiTargetName}
            </h3>
            <button
              type="button"
              onClick={() => setAiInsights(null)}
              className="ll-btn-secondary rounded-lg px-3 py-1 text-xs"
            >
              Close
            </button>
          </div>
          <pre className="max-h-96 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 text-xs text-[var(--text-secondary)]">
            {JSON.stringify(aiInsights, null, 2)}
          </pre>
        </div>
      )}

      {/* Express Interest Modal */}
      {interestTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form onSubmit={handleExpressInterest} className="ll-card w-full max-w-md space-y-4 p-6">
            <h2 className="text-lg font-semibold">
              Propose Investment — {interestTarget.business_name}
            </h2>
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              <AlertTriangle size={13} className="mr-1 inline" />
              This records proposed interest only. Financial transfers are disabled until legal
              authorisation is complete.
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as typeof tier)}
                className="ll-input px-3 py-2 text-xs"
              >
                <option value="mid_tier_community">Community Investor</option>
                <option value="high_tier">High-Tier Investor</option>
              </select>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value as typeof model)}
                className="ll-input px-3 py-2 text-xs"
              >
                <option value="equity">Equity Model</option>
                <option value="profit_sharing">Profit-Sharing Model</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Proposed Amount (₹ INR · Min ₹{interestTarget.min_contribution_inr})
              </label>
              <input
                type="number"
                required
                min={Number(interestTarget.min_contribution_inr || 100)}
                value={amountInr}
                onChange={(e) => setAmountInr(Number(e.target.value))}
                className="ll-input w-full px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={3}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              placeholder="Proposed terms, conditions, or questions for the founder..."
              className="ll-input w-full px-3 py-2 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setInterestTarget(null)}
                className="ll-btn-secondary rounded-xl px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
              >
                {submitting && <Loader2 size={14} className="animate-spin" />}
                Submit Proposed Interest
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
