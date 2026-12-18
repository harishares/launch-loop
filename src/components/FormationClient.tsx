"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileCheck,
  FileText,
  Flame,
  Loader2,
  Plus,
  Send,
  ShieldCheck,
  Upload,
} from "lucide-react";
import type { BusinessFormation, BusinessStructure } from "@/types/capital";

interface FormationDoc {
  id: string;
  formation_id: string;
  doc_type: string;
  title: string;
  status: "missing" | "drafted" | "uploaded" | "verified" | "rejected";
  file_name: string | null;
  reviewer_notes: string | null;
}

interface FormationMsg {
  id: string;
  formation_id: string;
  role: "user" | "assistant";
  content: string;
  structured_payload?: {
    recommended_structure?: string;
    missing_information?: string[];
    document_checklist?: string[];
    portal_steps?: string[];
    compliance_disclaimer?: string;
  } | null;
}

const STRUCTURE_LABELS: Record<BusinessStructure, string> = {
  sole_proprietorship: "Sole Proprietorship",
  partnership: "Partnership Firm",
  llp: "Limited Liability Partnership (LLP)",
  opc: "One Person Company (OPC)",
  private_limited: "Private Limited Company",
  public_limited: "Public Limited Company",
  section_8: "Section 8 (Non-Profit) Company",
};

export function FormationClient({
  initialFormations,
  initialDocuments,
  initialMessages,
  initialTab = "start",
}: {
  initialFormations: BusinessFormation[];
  initialDocuments: FormationDoc[];
  initialMessages: FormationMsg[];
  initialTab?: string;
}) {
  const [formations, setFormations] = useState(initialFormations);
  const [documents, setDocuments] = useState(initialDocuments);
  const [messages, setMessages] = useState(initialMessages);
  const [activeId, setActiveId] = useState(initialFormations[0]?.id || "");
  const [tab, setTab] = useState<
    "start" | "assistant" | "documents" | "tracker" | "compliance"
  >(
    (["start", "assistant", "documents", "tracker", "compliance"].includes(initialTab)
      ? initialTab
      : "start") as "start" | "assistant" | "documents" | "tracker" | "compliance"
  );

  // Create form
  const [bizName, setBizName] = useState("");
  const [activity, setActivity] = useState("");
  const [state, setState] = useState("Karnataka");
  const [foundersCount, setFoundersCount] = useState(2);
  const [capitalInr, setCapitalInr] = useState(100000);
  const [creating, setCreating] = useState(false);

  // AI chat
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // ANGEL/JUDGE/GUIDE integrated panel
  const [insights, setInsights] = useState<Record<string, unknown> | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);

  const active = formations.find((f) => f.id === activeId) || null;
  const activeDocs = documents.filter((d) => d.formation_id === activeId);
  const activeMsgs = messages.filter((m) => m.formation_id === activeId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const res = await fetch("/api/formation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        business_name: bizName,
        business_activity: activity,
        location_state: state,
        founders_count: foundersCount,
        initial_capital_inr: capitalInr,
      }),
    });
    const json = await res.json();
    setCreating(false);
    if (res.ok && json.formation) {
      setFormations((prev) => [json.formation, ...prev]);
      setActiveId(json.formation.id);
      setBizName("");
      setActivity("");
      setTab("assistant");
      // Reload docs seeded by server
      const allRes = await fetch("/api/formation").then((r) => r.json());
      if (allRes.documents) setDocuments(allRes.documents);
    }
  };

  const sendAssistantMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput("");
    setChatLoading(true);
    setAiError(null);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, formation_id: active.id, role: "user", content: text },
    ]);

    const res = await fetch("/api/formation/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ formation_id: active.id, message: text }),
    });
    const json = await res.json();
    setChatLoading(false);
    if (!res.ok) {
      setAiError(json.error || "Assistant request failed");
      return;
    }
    if (json.message) {
      setMessages((prev) => [...prev, json.message]);
    }
  };

  const updateStructureOrStatus = async (
    patch: Partial<{ selected_structure: BusinessStructure; registration_status: string }>
  ) => {
    if (!active) return;
    const res = await fetch("/api/formation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: active.id, ...patch }),
    });
    const json = await res.json();
    if (res.ok && json.formation) {
      setFormations((prev) => prev.map((f) => (f.id === active.id ? json.formation : f)));
    }
  };

  const uploadDocFile = async (docId: string, file: File) => {
    const fd = new FormData();
    fd.append("doc_id", docId);
    fd.append("file", file);
    const res = await fetch("/api/formation/documents", { method: "POST", body: fd });
    const json = await res.json();
    if (res.ok && json.document) {
      setDocuments((prev) => prev.map((d) => (d.id === docId ? json.document : d)));
    }
  };

  const togglePostRegTask = async (idx: number) => {
    if (!active) return;
    const updated = active.post_reg_compliance.map((item, i) =>
      i === idx ? { ...item, done: !item.done } : item
    );
    const res = await fetch("/api/formation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: active.id, post_reg_compliance: updated }),
    });
    const json = await res.json();
    if (res.ok && json.formation) {
      setFormations((prev) => prev.map((f) => (f.id === active.id ? json.formation : f)));
    }
  };

  const runTriangleInsights = async () => {
    if (!active) return;
    setLoadingInsights(true);
    setAiError(null);
    const res = await fetch("/api/capital/ai-insights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ context_type: "formation", context_id: active.id, mode: "triangle" }),
    });
    const json = await res.json();
    setLoadingInsights(false);
    if (!res.ok) setAiError(json.error || "AI insights failed");
    else setInsights(json.insights);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Business Formation AI</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Guided structure selection, personalized checklists, MCA/PAN/TAN/GST portal steps, and
            post-registration compliance. Users complete all legal signatures, OTPs, and payments
            directly on official portals.
          </p>
        </div>

        {formations.length > 0 && (
          <select
            value={activeId}
            onChange={(e) => setActiveId(e.target.value)}
            className="ll-input px-3 py-2 text-xs font-semibold"
          >
            {formations.map((f) => (
              <option key={f.id} value={f.id}>
                {f.business_name} ({f.registration_status.replace(/_/g, " ")})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Sub-navigation matching Business Formation sections */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
        {[
          { id: "start", label: "Start a Business", icon: Plus },
          { id: "assistant", label: "AI Registration Assistant", icon: Bot },
          { id: "documents", label: `Document Centre (${activeDocs.length})`, icon: FileText },
          { id: "tracker", label: "Application Tracker", icon: ClipboardList },
          { id: "compliance", label: "Compliance Dashboard", icon: ShieldCheck },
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

      {aiError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          {aiError}
        </div>
      )}

      {tab === "start" && (
        <form onSubmit={handleCreate} className="ll-card max-w-3xl space-y-4 p-6">
          <h2 className="text-base font-semibold">Start a Business Registration Profile</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={bizName}
              onChange={(e) => setBizName(e.target.value)}
              placeholder="Proposed Business Name"
              className="ll-input px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="State / City (e.g. Karnataka)"
              className="ll-input px-3 py-2 text-sm"
            />
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Number of Founders
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={foundersCount}
                onChange={(e) => setFoundersCount(Number(e.target.value))}
                className="ll-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Initial Capital (₹ INR)
              </label>
              <input
                type="number"
                min={0}
                value={capitalInr}
                onChange={(e) => setCapitalInr(Number(e.target.value))}
                className="ll-input w-full px-3 py-2 text-sm"
              />
            </div>
          </div>
          <textarea
            required
            minLength={5}
            rows={3}
            value={activity}
            onChange={(e) => setActivity(e.target.value)}
            placeholder="Describe your proposed business activity, products/services, and target customers..."
            className="ll-input w-full px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={creating}
            className="ll-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
          >
            {creating && <Loader2 size={14} className="animate-spin" />}
            Create Formation Profile &amp; Generate Checklist
          </button>
        </form>
      )}

      {!active && tab !== "start" ? (
        <div className="ll-card p-8 text-center text-sm text-[var(--text-secondary)]">
          Start a business profile first in the &ldquo;Start a Business&rdquo; tab.
        </div>
      ) : null}

      {active && tab === "assistant" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="ll-card flex flex-col justify-between p-5 lg:col-span-7">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">
                  Conversational Registration Assistant — {active.business_name}
                </h2>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  {active.recommended_structure
                    ? STRUCTURE_LABELS[active.recommended_structure]
                    : "Pending"}
                </span>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                <AlertTriangle size={13} className="mr-1.5 inline" />
                LaunchLoop guides you through official government portals. You must complete all
                legal signatures, OTPs, declarations, and statutory fee payments directly.
              </div>
            </div>

            <div className="my-4 max-h-96 space-y-3 overflow-y-auto pr-1">
              {activeMsgs.length === 0 ? (
                <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                  Ask anything: e.g. &ldquo;Should we incorporate as Private Limited or LLP?&rdquo;
                  or &ldquo;List the exact MCA SPICe+ steps for {active.business_name}.&rdquo;
                </p>
              ) : (
                activeMsgs.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl border p-3.5 text-xs ${
                      m.role === "user"
                        ? "ml-8 border-emerald-500/30 bg-emerald-500/10"
                        : "mr-4 border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]"
                    }`}
                  >
                    <div className="mb-1 text-[10px] font-bold uppercase text-[var(--text-muted)]">
                      {m.role === "user" ? "Founder" : "Business Formation AI"}
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    {m.structured_payload?.portal_steps &&
                      m.structured_payload.portal_steps.length > 0 && (
                        <ul className="mt-2 space-y-1 border-t border-[var(--border-subtle)] pt-2 text-[var(--text-secondary)]">
                          {m.structured_payload.portal_steps.map((s, i) => (
                            <li key={i}>• {s}</li>
                          ))}
                        </ul>
                      )}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={sendAssistantMessage} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about business structure, PAN/TAN/GST, or portal filings..."
                className="ll-input flex-1 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
              >
                {chatLoading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                Send
              </button>
            </form>
          </div>

          {/* Connected ANGEL / JUDGE / GUIDE */}
          <div className="ll-card space-y-4 p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">ANGEL • JUDGE • GUIDE</h3>
              <button
                type="button"
                disabled={loadingInsights}
                onClick={runTriangleInsights}
                className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs"
              >
                {loadingInsights ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Flame size={13} />
                )}
                Analyze Formation
              </button>
            </div>
            {!insights ? (
              <p className="text-xs text-[var(--text-secondary)]">
                Run integrated ANGEL (opportunities), JUDGE (missing documents &amp; regulatory
                risks), and GUIDE (actionable registration steps) on {active.business_name}.
              </p>
            ) : (
              <pre className="max-h-[420px] overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 text-xs text-[var(--text-secondary)]">
                {JSON.stringify(insights, null, 2)}
              </pre>
            )}
          </div>
        </div>
      )}

      {active && tab === "documents" && (
        <div className="ll-card space-y-3 p-6">
          <h2 className="text-base font-semibold">Document Centre — {active.business_name}</h2>
          <div className="space-y-3">
            {activeDocs.map((doc) => (
              <div
                key={doc.id}
                className="ll-card-elevated flex flex-wrap items-center justify-between gap-3 p-4 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <FileCheck size={15} className="text-emerald-400" />
                    <span className="text-sm font-semibold">{doc.title}</span>
                    <span className="rounded-full border border-[var(--border-subtle)] px-2 py-0.5 capitalize text-[var(--text-secondary)]">
                      {doc.status}
                    </span>
                  </div>
                  {doc.file_name && (
                    <div className="mt-1 text-[var(--text-muted)]">File: {doc.file_name}</div>
                  )}
                </div>
                <label className="ll-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 font-medium">
                  <Upload size={13} />
                  <span>Upload File</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadDocFile(doc.id, f);
                    }}
                  />
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      {active && tab === "tracker" && (
        <div className="space-y-4">
          <div className="ll-card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <div className="text-xs text-[var(--text-muted)]">Selected Business Structure</div>
              <select
                value={active.selected_structure || "private_limited"}
                onChange={(e) =>
                  updateStructureOrStatus({
                    selected_structure: e.target.value as BusinessStructure,
                  })
                }
                className="ll-input mt-1 px-3 py-1.5 text-xs font-semibold"
              >
                {Object.entries(STRUCTURE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <div className="text-xs text-[var(--text-muted)]">Application Status</div>
              <select
                value={active.registration_status}
                onChange={(e) => updateStructureOrStatus({ registration_status: e.target.value })}
                className="ll-input mt-1 px-3 py-1.5 text-xs font-semibold"
              >
                <option value="draft">Draft</option>
                <option value="in_progress">In Progress</option>
                <option value="portal_submitted">Portal Submitted (Awaiting Govt Review)</option>
                <option value="registered">Registered (COI Received)</option>
                <option value="post_reg_compliance">Post-Registration Compliance</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {(active.applicable_registrations || []).map((reg) => (
              <div key={reg.code} className="ll-card space-y-2 p-5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{reg.name}</span>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                    {reg.required ? "Required" : "Conditional"}
                  </span>
                </div>
                <div className="text-[var(--text-muted)]">Authority: {reg.authority}</div>
                <p className="text-[var(--text-secondary)]">{reg.notes}</p>
                <a
                  href={reg.portal_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-emerald-400 hover:underline"
                >
                  Open Official Portal <ExternalLink size={12} />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {active && tab === "compliance" && (
        <div className="ll-card space-y-3 p-6">
          <h2 className="text-base font-semibold">
            Post-Registration Compliance Checklist — {active.business_name}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Complete statutory post-incorporation obligations before applying for LaunchLoop Capital
            activation.
          </p>
          <div className="space-y-2 pt-2">
            {(active.post_reg_compliance || []).map((item, idx) => (
              <label
                key={idx}
                className="ll-card-elevated flex cursor-pointer items-center justify-between p-3.5 text-xs"
              >
                <span className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => togglePostRegTask(idx)}
                    className="accent-emerald-400"
                  />
                  <span className={item.done ? "line-through opacity-60" : "font-medium"}>
                    {item.task}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                  <CheckCircle2 size={13} className={item.done ? "text-emerald-400" : ""} />
                  {item.frequency}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
