"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { LaunchLoopLogo } from "@/components/LaunchLoopLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { UserRole } from "@/types/launchloop";
import { cn } from "@/lib/utils";

const ROLE_OPTIONS: { role: Exclude<UserRole, "admin">; title: string; subtitle: string }[] = [
  { role: "founder", title: "Startup Founder", subtitle: "Build, verify and raise" },
  { role: "student", title: "Student", subtitle: "Portfolio and startup work" },
  { role: "developer", title: "Developer", subtitle: "Join startup projects" },
  { role: "designer", title: "Designer", subtitle: "UI/UX & creative craft" },
  { role: "marketer", title: "Marketer", subtitle: "Growth, SEO & positioning" },
  { role: "mentor", title: "Mentor", subtitle: "Guide and validate" },
  { role: "investor", title: "Investor", subtitle: "Verified dealflow" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<Exclude<UserRole, "admin">>("founder");
  const [headline, setHeadline] = useState("");
  const [institution, setInstitution] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleComplete = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          primary_role: selectedRole,
          headline: headline.trim() || undefined,
          institution: institution.trim() || undefined,
          onboarding_completed: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save onboarding");
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete onboarding");
      setSaving(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <div className="absolute right-6 top-6">
        <ThemeToggle />
      </div>

      <div className="ll-card w-full max-w-xl p-8 shadow-2xl shadow-black/40">
        <LaunchLoopLogo size="md" />

        <h1 className="mt-6 text-2xl font-bold tracking-tight">Choose your role</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          LaunchLoop adapts every screen to what you do.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {ROLE_OPTIONS.map((item) => {
            const active = selectedRole === item.role;
            return (
              <button
                key={item.role}
                type="button"
                onClick={() => setSelectedRole(item.role)}
                className={cn(
                  "rounded-xl border p-4 text-left transition",
                  active
                    ? "border-emerald-400 bg-emerald-500/10"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] hover:border-[var(--border-emerald)]"
                )}
              >
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {item.title}
                </div>
                <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {item.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              Headline (optional)
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Full-stack CS student / SaaS founder"
              className="ll-input w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              University / Organization (optional)
            </label>
            <input
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="e.g. IIT / Acme Labs"
              className="ll-input w-full px-3 py-2 text-sm"
            />
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={saving}
          onClick={handleComplete}
          className="ll-btn-primary mt-6 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm"
        >
          {saving ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <>
              <span>Enter LaunchLoop</span>
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
