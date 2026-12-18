"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import type {
  IndividualDnaSkill,
  Profile,
  SkillCategory,
  SkillVerificationTier,
} from "@/types/launchloop";

const TIER_META: Record<
  SkillVerificationTier,
  { label: string; badgeClass: string; description: string }
> = {
  self_declared: {
    label: "Self-Declared",
    badgeClass: "border-slate-500/30 bg-slate-500/10 text-slate-300",
    description: "Added directly by you",
  },
  ai_assessed: {
    label: "AI-Assessed",
    badgeClass: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    description: "Evaluated by AI from submitted evidence",
  },
  practically_verified: {
    label: "SkillProof Verified",
    badgeClass: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
    description: "Passed practical SkillProof assessment",
  },
  project_demonstrated: {
    label: "Project Demonstrated",
    badgeClass: "border-amber-500/30 bg-amber-500/15 text-amber-300",
    description: "Backed by verified project contributions",
  },
};

export function ProfileDnaClient({
  initialProfile,
  initialSkills,
  metrics,
}: {
  initialProfile: Profile;
  initialSkills: IndividualDnaSkill[];
  metrics: {
    reliability_score: number;
    collaboration_count: number;
    tasks_completed: number;
    contribution_points: number;
  } | null;
}) {
  const [profile, setProfile] = useState(initialProfile);
  const [skills, setSkills] = useState(initialSkills);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillCategory, setNewSkillCategory] = useState<SkillCategory>("technical");
  const [newSkillScore, setNewSkillScore] = useState(60);
  const [newSkillEvidence, setNewSkillEvidence] = useState("");
  const [newSkillUrl, setNewSkillUrl] = useState("");
  const [addingSkill, setAddingSkill] = useState(false);

  const [challengeTarget, setChallengeTarget] = useState<string | null>(null);
  const [challengeNote, setChallengeNote] = useState("");

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    setProfileErr(null);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: profile.full_name || "",
          headline: profile.headline || "",
          bio: profile.bio || "",
          location: profile.location || "",
          remote_preference: profile.remote_preference,
          availability_hours_per_week: Number(profile.availability_hours_per_week),
          career_objectives: profile.career_objectives || "",
          interests: profile.interests,
          github_url: profile.github_url || "",
          linkedin_url: profile.linkedin_url || "",
          portfolio_url: profile.portfolio_url || "",
          institution: profile.institution || "",
          visibility: profile.visibility,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed");
      setProfile(json.profile);
      setProfileMsg("Profile and visibility settings saved.");
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    setAddingSkill(true);
    try {
      const res = await fetch("/api/profile/dna", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skill_name: newSkillName.trim(),
          category: newSkillCategory,
          proficiency_score: newSkillScore,
          evidence_summary: newSkillEvidence.trim() || "Self-declared in Individual DNA",
          evidence_url: newSkillUrl.trim() || undefined,
          is_public: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to add skill");
      setSkills((prev) => {
        const filtered = prev.filter((s) => s.id !== json.skill.id);
        return [json.skill, ...filtered];
      });
      setNewSkillName("");
      setNewSkillEvidence("");
      setNewSkillUrl("");
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : "Failed to add skill");
    } finally {
      setAddingSkill(false);
    }
  };

  const toggleSkillVisibility = async (skill: IndividualDnaSkill) => {
    const res = await fetch("/api/profile/dna", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: skill.id, is_public: !skill.is_public }),
    });
    const json = await res.json();
    if (res.ok && json.skill) {
      setSkills((prev) => prev.map((s) => (s.id === skill.id ? json.skill : s)));
    }
  };

  const submitChallenge = async (skillId: string) => {
    const res = await fetch("/api/profile/dna", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: skillId,
        challenged_by_user: true,
        challenge_note: challengeNote.trim() || "Requested reassessment of AI/automated score.",
      }),
    });
    const json = await res.json();
    if (res.ok && json.skill) {
      setSkills((prev) => prev.map((s) => (s.id === skillId ? json.skill : s)));
      setChallengeTarget(null);
      setChallengeNote("");
    }
  };

  const deleteSkill = async (skillId: string) => {
    const res = await fetch(`/api/profile/dna?id=${encodeURIComponent(skillId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setSkills((prev) => prev.filter((s) => s.id !== skillId));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Individual DNA &amp; Profile</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Evidence-based professional identity separating self-declared, AI-assessed, SkillProof,
            and project-demonstrated skills.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="rounded-full border border-[var(--border-emerald)] bg-emerald-500/10 px-3 py-1 font-medium text-emerald-300">
            Profile {profile.profile_completion}% complete
          </span>
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-[var(--text-secondary)]">
            Reliability {metrics?.reliability_score ?? 100}%
          </span>
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-[var(--text-secondary)]">
            {metrics?.contribution_points ?? 0} pts
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profile Form */}
        <form onSubmit={handleSaveProfile} className="ll-card space-y-4 p-6 lg:col-span-5">
          <h2 className="text-base font-semibold">Identity &amp; Privacy Controls</h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Full name</label>
              <input
                type="text"
                value={profile.full_name || ""}
                onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                className="ll-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Visibility</label>
              <select
                value={profile.visibility}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    visibility: e.target.value as Profile["visibility"],
                  })
                }
                className="ll-input w-full px-3 py-2 text-sm"
              >
                <option value="public">Public (anyone)</option>
                <option value="ecosystem">Ecosystem (signed-in members)</option>
                <option value="private">Private (only you)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Headline</label>
            <input
              type="text"
              value={profile.headline || ""}
              onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
              placeholder="e.g. Full-stack TypeScript & AI Builder"
              className="ll-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">Bio</label>
            <textarea
              rows={3}
              value={profile.bio || ""}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              placeholder="Describe what you build, learn, or invest in..."
              className="ll-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Location</label>
              <input
                type="text"
                value={profile.location || ""}
                onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                placeholder="City / Country"
                className="ll-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Work mode</label>
              <select
                value={profile.remote_preference}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    remote_preference: e.target.value as Profile["remote_preference"],
                  })
                }
                className="ll-input w-full px-3 py-2 text-sm"
              >
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">On-site</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Hrs/week</label>
              <input
                type="number"
                min={0}
                max={80}
                value={profile.availability_hours_per_week}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    availability_hours_per_week: Number(e.target.value),
                  })
                }
                className="ll-input w-full px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              Career Objectives
            </label>
            <input
              type="text"
              value={profile.career_objectives || ""}
              onChange={(e) => setProfile({ ...profile, career_objectives: e.target.value })}
              placeholder="e.g. Join an early-stage AI startup as founding engineer"
              className="ll-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              Interests (comma-separated)
            </label>
            <input
              type="text"
              value={(profile.interests || []).join(", ")}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  interests: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              placeholder="Healthtech, AI agents, FinTech, Climate"
              className="ll-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">GitHub URL</label>
              <input
                type="url"
                value={profile.github_url || ""}
                onChange={(e) => setProfile({ ...profile, github_url: e.target.value })}
                placeholder="https://github.com/..."
                className="ll-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">Portfolio / LinkedIn</label>
              <input
                type="url"
                value={profile.portfolio_url || ""}
                onChange={(e) => setProfile({ ...profile, portfolio_url: e.target.value })}
                placeholder="https://..."
                className="ll-input w-full px-3 py-2 text-sm"
              />
            </div>
          </div>

          {profileErr && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              <AlertCircle size={14} />
              <span>{profileErr}</span>
            </div>
          )}
          {profileMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              <CheckCircle2 size={14} />
              <span>{profileMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="ll-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm"
          >
            {savingProfile && <Loader2 size={15} className="animate-spin" />}
            <span>Save Profile</span>
          </button>
        </form>

        {/* Individual DNA Skills & Evidence */}
        <div className="space-y-6 lg:col-span-7">
          <form onSubmit={handleAddSkill} className="ll-card space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Add Self-Declared Skill to Individual DNA</h2>
              <span className="text-xs text-[var(--text-muted)]">
                Verification requires SkillProof or Project Evidence
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                placeholder="Skill (e.g. React, SQL, SEO)"
                className="ll-input px-3 py-2 text-sm"
              />
              <select
                value={newSkillCategory}
                onChange={(e) => setNewSkillCategory(e.target.value as SkillCategory)}
                className="ll-input px-3 py-2 text-sm"
              >
                <option value="technical">Technical</option>
                <option value="creative">Creative</option>
                <option value="business">Business</option>
                <option value="communication">Communication</option>
              </select>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={newSkillScore}
                  onChange={(e) => setNewSkillScore(Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
                <span className="w-10 text-right text-xs font-semibold">{newSkillScore}%</span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={newSkillEvidence}
                onChange={(e) => setNewSkillEvidence(e.target.value)}
                placeholder="Evidence summary (projects built, coursework, etc.)"
                className="ll-input px-3 py-2 text-sm"
              />
              <input
                type="url"
                value={newSkillUrl}
                onChange={(e) => setNewSkillUrl(e.target.value)}
                placeholder="Supporting link (optional)"
                className="ll-input px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={addingSkill}
              className="ll-btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              {addingSkill ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              <span>Add Skill</span>
            </button>
          </form>

          <div className="ll-card p-6">
            <h2 className="mb-4 text-base font-semibold">Your Individual DNA Skill Matrix</h2>

            {skills.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-sm text-[var(--text-secondary)]">
                No skills recorded yet. Add your self-declared skills above or complete an optional{" "}
                <a href="/skillproof" className="text-emerald-400 underline">
                  SkillProof challenge
                </a>{" "}
                to add practically verified skills.
              </div>
            ) : (
              <div className="space-y-3">
                {skills.map((skill) => {
                  const meta = TIER_META[skill.tier];
                  return (
                    <div
                      key={skill.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[var(--text-primary)]">
                              {skill.skill_name}
                            </span>
                            <span className="rounded-full border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] capitalize text-[var(--text-muted)]">
                              {skill.category}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            {skill.challenged_by_user && (
                              <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-300">
                                Assessment Challenged
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                            Evidence: {skill.evidence_summary}
                          </p>
                          {skill.challenge_note && (
                            <p className="mt-1 text-xs text-amber-300">
                              Challenge note: {skill.challenge_note}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-emerald-400">
                            {skill.proficiency_score}%
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleSkillVisibility(skill)}
                            title={skill.is_public ? "Publicly visible" : "Hidden from public"}
                            className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          >
                            {skill.is_public ? <Eye size={14} /> : <EyeOff size={14} />}
                          </button>
                          {skill.tier !== "self_declared" && (
                            <button
                              type="button"
                              onClick={() =>
                                setChallengeTarget(challengeTarget === skill.id ? null : skill.id)
                              }
                              title="Challenge AI/automated assessment"
                              className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-amber-300"
                            >
                              <ShieldAlert size={14} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteSkill(skill.id)}
                            title="Remove skill"
                            className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-rose-400"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-black/30">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-green-400"
                          style={{ width: `${skill.proficiency_score}%` }}
                        />
                      </div>

                      {challengeTarget === skill.id && (
                        <div className="mt-3 flex gap-2">
                          <input
                            type="text"
                            value={challengeNote}
                            onChange={(e) => setChallengeNote(e.target.value)}
                            placeholder="Explain why you are challenging this assessment..."
                            className="ll-input flex-1 px-3 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => submitChallenge(skill.id)}
                            className="ll-btn-primary rounded-lg px-3 py-1.5 text-xs"
                          >
                            Submit Challenge
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
