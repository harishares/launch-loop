"use client";

import React, { useEffect, useState } from "react";
import { Shield } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { COMPLIANCE_CHECKLIST_KEYS } from "@/lib/compliance";
import type { CapitalListing } from "@/types/capital";

export default function AdminPage() {
  const [data, setData] = useState<{
    users: { id: string; email: string; full_name: string | null; primary_role: string; is_suspended: boolean }[];
    projects: { id: string; title: string; stage: string; industry: string; visibility: string }[];
    abuseReports: { id: string; target_type: string; target_id: string; reason: string; status: string }[];
    aiUsageLogs: { id: string; agent_name: string; provider: string; status: string; created_at: string }[];
    capitalListings?: CapitalListing[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [complianceErr, setComplianceErr] = useState<string | null>(null);

  const load = () => {
    fetch("/api/admin")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Forbidden");
        setData(j);
      })
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const updateUserRole = async (target_user_id: string, primary_role: string) => {
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_role", target_user_id, primary_role }),
    });
    load();
  };

  const resolveReport = async (report_id: string, status: string) => {
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "resolve_abuse_report", report_id, status }),
    });
    load();
  };

  const updateCapitalCompliance = async (
    listing_id: string,
    next_status: string,
    checklistPatch?: Record<string, boolean>
  ) => {
    setComplianceErr(null);
    const res = await fetch("/api/capital/compliance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listing_id,
        next_status,
        compliance_checklist: checklistPatch,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setComplianceErr(
        json.missingKeys
          ? `${json.error} Missing: ${json.missingKeys.join(", ")}`
          : json.error || "Compliance update failed"
      );
      return;
    }
    load();
  };

  return (
    <AppShell profile={null}>
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Shield className="text-emerald-400" size={22} />
          <h1 className="text-2xl font-bold tracking-tight">Admin Governance</h1>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {data && (
          <div className="space-y-6">
            <div className="ll-card p-5">
              <h2 className="mb-3 text-base font-semibold">Users &amp; Roles ({data.users.length})</h2>
              <div className="space-y-2">
                {data.users.map((u) => (
                  <div
                    key={u.id}
                    className="ll-card-elevated flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-semibold">{u.full_name || u.email}</span>{" "}
                      <span className="text-[var(--text-muted)]">({u.email})</span>
                    </div>
                    <select
                      value={u.primary_role}
                      onChange={(e) => updateUserRole(u.id, e.target.value)}
                      className="ll-input px-2.5 py-1 text-xs"
                    >
                      {["student", "founder", "developer", "designer", "marketer", "mentor", "investor", "admin"].map(
                        (r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            <div className="ll-card p-5">
              <h2 className="mb-3 text-base font-semibold">
                Abuse Reports ({data.abuseReports.length})
              </h2>
              {data.abuseReports.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No abuse reports logged.</p>
              ) : (
                <div className="space-y-2">
                  {data.abuseReports.map((r) => (
                    <div
                      key={r.id}
                      className="ll-card-elevated flex items-center justify-between px-4 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-semibold uppercase">{r.target_type}</span>: {r.reason}
                      </div>
                      <select
                        value={r.status}
                        onChange={(e) => resolveReport(r.id, e.target.value)}
                        className="ll-input px-2.5 py-1 text-xs"
                      >
                        <option value="open">Open</option>
                        <option value="reviewed">Reviewed</option>
                        <option value="resolved">Resolved</option>
                        <option value="dismissed">Dismissed</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="ll-card p-5">
              <h2 className="mb-3 text-base font-semibold">
                Capital Compliance &amp; Approval Queue ({(data.capitalListings || []).length})
              </h2>
              {complianceErr && (
                <div className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                  {complianceErr}
                </div>
              )}
              {(data.capitalListings || []).length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No Capital listings in queue.</p>
              ) : (
                <div className="space-y-4">
                  {(data.capitalListings || []).map((l) => (
                    <div key={l.id} className="ll-card-elevated space-y-3 p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-semibold">{l.business_name}</span>{" "}
                          <span className="text-[var(--text-muted)]">({l.industry})</span>
                        </div>
                        <select
                          value={l.compliance_status}
                          onChange={(e) => updateCapitalCompliance(l.id, e.target.value)}
                          className="ll-input px-2.5 py-1 text-xs"
                        >
                          <option value="pre_launch">Pre-Launch</option>
                          <option value="draft">Draft</option>
                          <option value="submitted">Submitted</option>
                          <option value="document_review">Document Review</option>
                          <option value="professional_review">Professional Review</option>
                          <option value="regulatory_clearance">Regulatory Clearance</option>
                          <option value="approved">Approved</option>
                          <option value="capital_ready">Capital Ready (Active)</option>
                        </select>
                      </div>
                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {COMPLIANCE_CHECKLIST_KEYS.map((item) => {
                          const checked = Boolean(l.compliance_checklist?.[item.key]);
                          return (
                            <label key={item.key} className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  updateCapitalCompliance(l.id, l.compliance_status, {
                                    [item.key]: e.target.checked,
                                  })
                                }
                                className="accent-emerald-400"
                              />
                              <span>{item.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="ll-card p-5">
              <h2 className="mb-3 text-base font-semibold">
                AI Usage &amp; Error Audit ({data.aiUsageLogs.length})
              </h2>
              <div className="space-y-1.5 text-xs">
                {data.aiUsageLogs.slice(0, 15).map((log) => (
                  <div key={log.id} className="flex justify-between border-b border-[var(--border-subtle)] py-1.5">
                    <span>
                      {log.agent_name} ({log.provider})
                    </span>
                    <span className={log.status === "success" ? "text-emerald-400" : "text-rose-300"}>
                      {log.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
