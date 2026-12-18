"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Flag, Loader2, ShieldAlert, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";

export default function SettingsPage() {
  const router = useRouter();
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [reportType, setReportType] = useState<"user" | "project" | "message">("project");
  const [reportTargetId, setReportTargetId] = useState("");
  const [reportReason, setReportReason] = useState("");

  const handleExport = async () => {
    setExporting(true);
    setErrorMsg(null);
    const res = await fetch("/api/account");
    const json = await res.json();
    setExporting(false);
    if (!res.ok) {
      setErrorMsg(json.error || "Failed to export data");
      return;
    }
    const blob = new Blob([JSON.stringify(json, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `launchloop-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg("Your LaunchLoop data export has been downloaded.");
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    setErrorMsg(null);
    const res = await fetch("/api/account", { method: "DELETE" });
    const json = await res.json();
    setDeleting(false);
    if (!res.ok) {
      setErrorMsg(json.error || "Account deletion failed");
      return;
    }
    router.push("/");
  };

  const handleSubmitAbuseReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        target_type: reportType,
        target_id: reportTargetId,
        reason: reportReason,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setErrorMsg(json.error || "Could not submit abuse report");
      return;
    }
    setStatusMsg("Abuse report submitted for admin review.");
    setReportTargetId("");
    setReportReason("");
  };

  return (
    <AppShell profile={null}>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Security, Privacy &amp; Account</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Export your personal data, report abuse, or permanently delete your account.
          </p>
        </div>

        {statusMsg && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        <div className="ll-card space-y-3 p-6">
          <h2 className="text-base font-semibold">Data Privacy &amp; Export</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Private startup ideas are isolated via Supabase Row Level Security and are never used to
            train external AI models. Download a complete JSON copy of your profile, skills,
            projects, and AI analyses at any time.
          </p>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="ll-btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            Export My Data (JSON)
          </button>
        </div>

        <form onSubmit={handleSubmitAbuseReport} className="ll-card space-y-3 p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Flag size={16} className="text-amber-400" />
            Report Abuse or Policy Violation
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as typeof reportType)}
              className="ll-input px-3 py-2 text-xs"
            >
              <option value="project">Project</option>
              <option value="user">User</option>
              <option value="message">Message</option>
            </select>
            <input
              type="text"
              required
              value={reportTargetId}
              onChange={(e) => setReportTargetId(e.target.value)}
              placeholder="Target UUID"
              className="ll-input px-3 py-2 text-xs"
            />
          </div>
          <textarea
            required
            minLength={5}
            rows={2}
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Describe the issue..."
            className="ll-input w-full px-3 py-2 text-xs"
          />
          <button type="submit" className="ll-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold">
            Submit Report
          </button>
        </form>

        <div className="ll-card space-y-3 border-rose-500/30 p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold text-rose-300">
            <ShieldAlert size={16} />
            Danger Zone — Account Deletion
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Permanently deletes your LaunchLoop profile, Individual DNA, and owned workspaces.
          </p>
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300"
            >
              Delete My Account
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAccount}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white"
              >
                <Trash2 size={14} />
                {deleting ? "Deleting..." : "Confirm Permanent Deletion"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="ll-btn-secondary rounded-xl px-3 py-2 text-xs"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
