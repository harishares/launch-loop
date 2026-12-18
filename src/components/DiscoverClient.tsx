"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  Loader2,
  MapPin,
  Search,
  Send,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import type { MatchExplanation } from "@/lib/matchmaking";
import type { IndividualDnaSkill, Profile, Project, ProjectPosition } from "@/types/launchloop";

interface EnrichedProject extends Project {
  project_positions?: ProjectPosition[];
  isBookmarked?: boolean;
  matchExplanation?: MatchExplanation | null;
}

interface PersonResult extends Profile {
  individual_dna_skills?: IndividualDnaSkill[];
}

export function DiscoverClient({
  initialQuery = "",
  isAuthenticated,
}: {
  initialQuery?: string;
  isAuthenticated: boolean;
}) {
  const [tab, setTab] = useState<"projects" | "talent">("projects");
  const [q, setQ] = useState(initialQuery);
  const [stage, setStage] = useState("");
  const [skill, setSkill] = useState("");
  const [role, setRole] = useState("");
  const [remoteOnly, setRemoteOnly] = useState(false);

  const [projects, setProjects] = useState<EnrichedProject[]>([]);
  const [people, setPeople] = useState<PersonResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [applyTarget, setApplyTarget] = useState<{
    project: EnrichedProject;
    positionId?: string | null;
  } | null>(null);
  const [coverNote, setCoverNote] = useState("");
  const [submittingApp, setSubmittingApp] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (stage) params.set("stage", stage);
      if (skill) params.set("skill", skill);
      if (role) params.set("role", role);
      if (remoteOnly) params.set("remote", "true");

      const res = await fetch(`/api/discover?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load discover feed");
      setProjects(json.projects || []);
      setPeople(json.people || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Discover query failed");
    } finally {
      setLoading(false);
    }
  }, [q, stage, skill, role, remoteOnly]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const toggleBookmark = async (projectId: string) => {
    if (!isAuthenticated) {
      setFeedback("Sign in to bookmark opportunities.");
      return;
    }
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: projectId }),
    });
    const json = await res.json();
    if (res.ok) {
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, isBookmarked: json.bookmarked } : p))
      );
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTarget) return;
    setSubmittingApp(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${applyTarget.project.id}/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          position_id: applyTarget.positionId ?? null,
          cover_note: coverNote,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Application failed");
      setFeedback(`Application submitted to ${applyTarget.project.title}.`);
      setApplyTarget(null);
      setCoverNote("");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not submit application");
    } finally {
      setSubmittingApp(false);
    }
  };

  const sendConnection = async (recipientId: string, name: string | null) => {
    const res = await fetch("/api/connections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipient_id: recipientId }),
    });
    const json = await res.json();
    if (res.ok) {
      setFeedback(`Connection request sent to ${name || "member"}.`);
    } else {
      setFeedback(json.error || "Could not send connection request.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Discover Ecosystem</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Find projects, open roles, complementary teammates, mentors, and startups with
            explainable DNA matchmaking.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("projects")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === "projects" ? "ll-btn-primary" : "ll-btn-secondary"
            }`}
          >
            <Briefcase size={14} className="mr-1.5 inline" />
            Projects &amp; Roles ({projects.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("talent")}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === "talent" ? "ll-btn-primary" : "ll-btn-secondary"
            }`}
          >
            <Users size={14} className="mr-1.5 inline" />
            Talent &amp; Mentors ({people.length})
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="ll-card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search title, problem, industry, or skills..."
            className="ll-input w-full py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <input
          type="text"
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
          placeholder="Filter by skill (e.g. React)"
          className="ll-input px-3 py-2 text-sm"
        />

        {tab === "projects" ? (
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            className="ll-input px-3 py-2 text-sm"
          >
            <option value="">All stages</option>
            <option value="idea">Idea</option>
            <option value="validation">Validation</option>
            <option value="prototype">Prototype</option>
            <option value="mvp">MVP</option>
            <option value="pre-seed">Pre-seed</option>
            <option value="seed">Seed</option>
          </select>
        ) : (
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="ll-input px-3 py-2 text-sm"
          >
            <option value="">All roles</option>
            <option value="student">Student</option>
            <option value="developer">Developer</option>
            <option value="designer">Designer</option>
            <option value="marketer">Marketer</option>
            <option value="founder">Founder</option>
            <option value="mentor">Mentor</option>
            <option value="investor">Investor</option>
          </select>
        )}

        <label className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={remoteOnly}
            onChange={(e) => setRemoteOnly(e.target.checked)}
            className="accent-emerald-400"
          />
          Remote-friendly only
        </label>
      </div>

      {feedback && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={14} />
            {feedback}
          </span>
          <button type="button" onClick={() => setFeedback(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-[var(--text-secondary)]">
          <Loader2 size={18} className="mr-2 animate-spin text-emerald-400" />
          Loading ecosystem records...
        </div>
      ) : tab === "projects" ? (
        projects.length === 0 ? (
          <div className="ll-card p-10 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              No projects match these filters yet.
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              LaunchLoop only displays real database projects—create the first startup or adjust
              your filters.
            </p>
            <Link
              href="/projects"
              className="ll-btn-primary mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs"
            >
              Create a Project
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {projects.map((p) => {
              const openPositions = (p.project_positions || []).filter(
                (pos) => pos.status === "open"
              );
              return (
                <div key={p.id} className="ll-card flex flex-col justify-between p-6">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/projects/${p.id}`}
                            className="text-lg font-semibold hover:text-emerald-400"
                          >
                            {p.title}
                          </Link>
                          <span className="rounded-full border border-[var(--border-emerald)] bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                            {p.stage}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                          <span>{p.industry}</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={12} />
                            {p.remote_friendly ? "Remote-friendly" : p.location || "On-site"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {p.matchExplanation && (
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                            {p.matchExplanation.compatibilityScore}% match
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleBookmark(p.id)}
                          aria-label="Bookmark project"
                          className={`rounded-lg border p-1.5 transition ${
                            p.isBookmarked
                              ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                              : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                          }`}
                        >
                          <Bookmark size={14} />
                        </button>
                      </div>
                    </div>

                    <p className="mt-3 line-clamp-2 text-sm text-[var(--text-secondary)]">
                      {p.problem_statement}
                    </p>

                    {p.required_skills && p.required_skills.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {p.required_skills.map((sk) => (
                          <span
                            key={sk}
                            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    )}

                    {p.matchExplanation && (
                      <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 text-xs">
                        <div className="flex items-center gap-1.5 font-semibold text-emerald-400">
                          <Sparkles size={13} />
                          <span>Matchmaking Explanation</span>
                        </div>
                        <ul className="mt-1.5 space-y-1 text-[var(--text-secondary)]">
                          {p.matchExplanation.reasons.map((r, idx) => (
                            <li key={idx}>• {r}</li>
                          ))}
                          {p.matchExplanation.missingSkills.length > 0 && (
                            <li className="text-amber-300">
                              • Missing required skills:{" "}
                              {p.matchExplanation.missingSkills.join(", ")}
                            </li>
                          )}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
                    <span className="text-xs text-[var(--text-muted)]">
                      {openPositions.length} open position{openPositions.length === 1 ? "" : "s"}
                    </span>
                    <div className="flex gap-2">
                      <Link
                        href={`/projects/${p.id}`}
                        className="ll-btn-secondary rounded-xl px-3.5 py-1.5 text-xs font-medium"
                      >
                        View Project DNA
                      </Link>
                      {isAuthenticated && (
                        <button
                          type="button"
                          onClick={() =>
                            setApplyTarget({
                              project: p,
                              positionId: openPositions[0]?.id ?? null,
                            })
                          }
                          className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs"
                        >
                          <Send size={12} />
                          Apply
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : people.length === 0 ? (
        <div className="ll-card p-10 text-center text-sm text-[var(--text-secondary)]">
          {isAuthenticated
            ? "No visible profiles match your current filters."
            : "Sign in to discover students, developers, designers, marketers, and mentors."}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {people.map((person) => (
            <div key={person.id} className="ll-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">
                      {person.full_name || "LaunchLoop Member"}
                    </div>
                    <div className="text-xs capitalize text-emerald-400">
                      {person.primary_role} · {person.availability_hours_per_week}h/wk
                    </div>
                  </div>
                  <span className="rounded-full border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] capitalize text-[var(--text-muted)]">
                    {person.remote_preference}
                  </span>
                </div>
                {person.headline && (
                  <p className="mt-2 text-xs text-[var(--text-secondary)]">{person.headline}</p>
                )}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(person.individual_dna_skills || [])
                    .filter((s) => s.is_public)
                    .slice(0, 6)
                    .map((sk) => (
                      <span
                        key={sk.id}
                        className={`rounded-md border px-2 py-0.5 text-[10px] ${
                          sk.tier === "practically_verified" || sk.tier === "project_demonstrated"
                            ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                            : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {sk.skill_name}
                        {sk.tier === "practically_verified" ? " ✓" : ""}
                      </span>
                    ))}
                </div>
              </div>

              <div className="mt-4 flex justify-end border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  onClick={() => sendConnection(person.id, person.full_name)}
                  className="ll-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium"
                >
                  <UserPlus size={13} />
                  Connect
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Apply Modal */}
      {applyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form onSubmit={handleApply} className="ll-card w-full max-w-md space-y-4 p-6">
            <h2 className="text-lg font-semibold">Apply to {applyTarget.project.title}</h2>
            {(applyTarget.project.project_positions || []).length > 0 && (
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                  Position
                </label>
                <select
                  value={applyTarget.positionId || ""}
                  onChange={(e) =>
                    setApplyTarget({ ...applyTarget, positionId: e.target.value || null })
                  }
                  className="ll-input w-full px-3 py-2 text-sm"
                >
                  {applyTarget.project.project_positions!.map((pos) => (
                    <option key={pos.id} value={pos.id}>
                      {pos.title} ({pos.commitment_type})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                Why are you a great fit?
              </label>
              <textarea
                required
                minLength={10}
                rows={4}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder="Share relevant projects, availability, and how you can help..."
                className="ll-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setApplyTarget(null)}
                className="ll-btn-secondary rounded-xl px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingApp}
                className="ll-btn-primary rounded-xl px-4 py-2 text-xs"
              >
                {submittingApp ? "Submitting..." : "Submit Application"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
