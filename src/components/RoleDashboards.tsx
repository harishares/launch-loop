"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bookmark,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Dna,
  Flame,
  Plus,
  Shield,
  Users,
} from "lucide-react";
import { CircularGauge } from "@/components/CircularGauge";
import type {
  IndividualDnaSkill,
  Profile,
  Project,
  StartupWorkspace,
} from "@/types/launchloop";

export interface DashboardBundle {
  profile: Profile;
  skills: IndividualDnaSkill[];
  metrics: {
    reliability_score: number;
    collaboration_count: number;
    tasks_completed: number;
    contribution_points: number;
  } | null;
  myProjects: Project[];
  openPositionsCount: number;
  pendingApplicationsCount: number;
  myApplications: { id: string; status: string; project_id: string; projects?: { title: string } | null }[];
  myTasks: { id: string; title: string; priority: string; status: string; project_id: string }[];
  workspaces: StartupWorkspace[];
  analysesCount: number;
  ecosystemProjects: Project[];
  investorInterests: { id: string; project_id: string; pipeline_stage: string }[];
  publicReports: { id: string; title: string; created_at: string }[];
  skillproofPassedCount: number;
}

export function RoleDashboardClient({ data }: { data: DashboardBundle }) {
  const role = data.profile.primary_role;

  if (role === "founder") return <FounderDashboard data={data} />;
  if (role === "mentor") return <MentorDashboard data={data} />;
  if (role === "investor") return <InvestorDashboard data={data} />;
  if (role === "admin") return <AdminOverviewCard data={data} />;
  return <BuilderStudentDashboard data={data} />;
}

function FounderDashboard({ data }: { data: DashboardBundle }) {
  const primaryProject = data.myProjects[0] || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {primaryProject ? primaryProject.title : "Founder Workspace"}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {primaryProject
              ? `${primaryProject.stage} · ${primaryProject.industry} · Trust ${primaryProject.trust_score}`
              : `Welcome, ${data.profile.full_name || data.profile.email}. Create your first project or startup analysis.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/projects"
            className="ll-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
          >
            <Plus size={14} />
            {primaryProject ? "Manage Projects" : "Create Project"}
          </Link>
          <Link
            href="/startup-engine"
            className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Flame size={14} />
            Open AI Startup Engine
          </Link>
        </div>
      </div>

      {/* Top Row matching mid_004.png */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="ll-card flex flex-col items-center justify-center p-6 text-center">
          <CircularGauge
            value={primaryProject ? primaryProject.trust_score : 0}
            label="TRUST SCORE"
            sublabel={primaryProject ? "Project DNA" : "No project yet"}
          />
          <p className="mt-3 text-xs text-[var(--text-secondary)]">
            {primaryProject
              ? "Calculated from project verification, milestones, and team evidence."
              : "Create a project to start building verified Trust & Readiness."}
          </p>
        </div>

        <div className="ll-card flex flex-col items-center justify-center p-6 text-center">
          <CircularGauge
            value={primaryProject ? primaryProject.readiness_score : 0}
            label="READINESS"
            sublabel="Investor-grade at 80"
          />
          <div className="mt-4 grid w-full grid-cols-2 gap-2 text-left text-xs">
            <StatChip label="Active Projects" value={data.myProjects.length} />
            <StatChip label="Open Positions" value={data.openPositionsCount} />
            <StatChip label="Pending Apps" value={data.pendingApplicationsCount} />
            <StatChip label="AI Analyses" value={data.analysesCount} />
          </div>
        </div>

        <div className="ll-card space-y-3 p-6">
          <h2 className="text-sm font-semibold">Startup Engine &amp; Next Actions</h2>
          <div className="space-y-2.5 text-xs">
            <Link
              href="/startup-engine"
              className="ll-card-elevated block p-3 transition hover:border-[var(--border-emerald)]"
            >
              <div className="font-semibold text-emerald-400">
                Run Triangle Analysis ({data.workspaces.length} workspaces)
              </div>
              <div className="mt-0.5 text-[var(--text-secondary)]">
                Get ANGEL opportunities, JUDGE critique, and GUIDE roadmap.
              </div>
            </Link>
            <Link
              href="/discover"
              className="ll-card-elevated block p-3 transition hover:border-[var(--border-emerald)]"
            >
              <div className="font-semibold text-[var(--text-primary)]">
                Discover Complementary Talent
              </div>
              <div className="mt-0.5 text-[var(--text-secondary)]">
                Match Individual DNA skills against your Project DNA gaps.
              </div>
            </Link>
            <Link
              href="/journey"
              className="ll-card-elevated block p-3 transition hover:border-[var(--border-emerald)]"
            >
              <div className="font-semibold text-[var(--text-primary)]">
                12-Stage Startup Journey
              </div>
              <div className="mt-0.5 text-[var(--text-secondary)]">
                Track validation, registration, and investor readiness checklists.
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Active Tasks & Projects */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="ll-card p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold">Your Projects</h2>
            <Link href="/projects" className="text-xs text-emerald-400 hover:underline">
              View all →
            </Link>
          </div>
          {data.myProjects.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              No projects created yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.myProjects.map((p) => (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className="ll-card-elevated flex items-center justify-between p-3.5 text-sm transition hover:border-[var(--border-emerald)]"
                >
                  <div>
                    <div className="font-semibold">{p.title}</div>
                    <div className="text-xs capitalize text-[var(--text-muted)]">
                      {p.stage} · {p.industry}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-emerald-400">
                    {p.readiness_score}% ready
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="ll-card p-6">
          <h2 className="mb-3 text-base font-semibold">Assigned Tasks</h2>
          {data.myTasks.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              No active tasks assigned to you yet.
            </p>
          ) : (
            <div className="space-y-2">
              {data.myTasks.slice(0, 6).map((t) => (
                <Link
                  key={t.id}
                  href={`/projects/${t.project_id}`}
                  className="ll-card-elevated flex items-center justify-between px-3.5 py-2.5 text-xs"
                >
                  <span className="font-medium">{t.title}</span>
                  <span className="capitalize text-emerald-400">{t.status.replace("_", " ")}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BuilderStudentDashboard({ data }: { data: DashboardBundle }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight capitalize">
            {data.profile.primary_role} Dashboard
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Track your Individual DNA, optional SkillProof badges, project applications, and team
            contributions.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/skillproof" className="ll-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold">
            <Award size={14} />
            Optional SkillProof
          </Link>
          <Link href="/discover" className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs">
            <Briefcase size={14} />
            Discover Projects
          </Link>
        </div>
      </div>

      {/* Top Grid matching frame_008.png */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="ll-card flex flex-col items-center justify-center p-6 text-center">
          <CircularGauge
            value={data.profile.profile_completion}
            label="PROFILE DNA"
            sublabel={`${data.metrics?.contribution_points ?? 0} contribution pts`}
          />
          <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs">
            <span className="rounded-full border border-[var(--border-subtle)] px-3 py-1">
              {data.skillproofPassedCount} SkillProof verified
            </span>
            <span className="rounded-full border border-[var(--border-subtle)] px-3 py-1">
              {data.metrics?.tasks_completed ?? 0} tasks done
            </span>
          </div>
        </div>

        <div className="ll-card p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Dna size={15} className="text-emerald-400" />
              Individual DNA Skills
            </h2>
            <Link href="/profile" className="text-xs text-emerald-400 hover:underline">
              Edit DNA
            </Link>
          </div>
          {data.skills.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              No skills added yet. Add skills in Individual DNA or try SkillProof.
            </p>
          ) : (
            <div className="space-y-3">
              {data.skills.slice(0, 5).map((sk) => (
                <div key={sk.id} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-medium">
                      {sk.skill_name}{" "}
                      <span className="text-[10px] text-[var(--text-muted)]">
                        ({sk.tier.replace("_", " ")})
                      </span>
                    </span>
                    <span className="text-emerald-400">{sk.proficiency_score}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/30">
                    <div
                      className="h-full rounded-full bg-emerald-400"
                      style={{ width: `${sk.proficiency_score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ll-card p-6">
          <h2 className="mb-3 text-sm font-semibold">Your Applications ({data.myApplications.length})</h2>
          {data.myApplications.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              You haven&apos;t applied to any projects yet. Explore open roles in Discover.
            </p>
          ) : (
            <div className="space-y-2">
              {data.myApplications.slice(0, 5).map((app) => (
                <Link
                  key={app.id}
                  href={`/projects/${app.project_id}`}
                  className="ll-card-elevated flex items-center justify-between px-3 py-2.5 text-xs"
                >
                  <span className="font-medium">{app.projects?.title || "Project"}</span>
                  <span className="capitalize text-emerald-400">{app.status}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recommended Projects & Active Tasks */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="ll-card p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold">Ecosystem Opportunities</h2>
            <Link href="/discover" className="text-xs text-emerald-400 hover:underline">
              Explore all →
            </Link>
          </div>
          {data.ecosystemProjects.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              No ecosystem projects published yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.ecosystemProjects.slice(0, 4).map((p) => (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className="ll-card-elevated flex items-center justify-between p-3.5 text-xs"
                >
                  <div>
                    <div className="text-sm font-semibold">{p.title}</div>
                    <div className="text-[var(--text-muted)]">
                      {p.industry} · {p.stage}
                    </div>
                  </div>
                  <ArrowRight size={14} className="text-emerald-400" />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="ll-card p-6">
          <h2 className="mb-3 text-base font-semibold">My Collaborations &amp; Tasks</h2>
          {data.myTasks.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              No tasks assigned yet. Join a team to start tracking tasks and contributions.
            </p>
          ) : (
            <div className="space-y-2">
              {data.myTasks.slice(0, 5).map((t) => (
                <Link
                  key={t.id}
                  href={`/projects/${t.project_id}`}
                  className="ll-card-elevated flex items-center justify-between px-3.5 py-2.5 text-xs"
                >
                  <span className="font-medium">{t.title}</span>
                  <span className="capitalize text-emerald-400">{t.status.replace("_", " ")}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MentorDashboard({ data }: { data: DashboardBundle }) {
  const [selectedProject, setSelectedProject] = useState(data.ecosystemProjects[0]?.id || "");
  const [feedback, setFeedback] = useState("");
  const [rating, setRating] = useState(5);
  const [msg, setMsg] = useState<string | null>(null);

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    const res = await fetch("/api/mentor/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: selectedProject, rating, feedback }),
    });
    if (res.ok) {
      setMsg("Mentor feedback recorded.");
      setFeedback("");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Mentor Workspace · {data.profile.full_name || "Mentor"}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Discover startups needing guidance, review milestones, and submit structured feedback.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="ll-card space-y-3 p-6 lg:col-span-7">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <ClipboardCheck size={16} className="text-emerald-400" />
            Ecosystem Startups Open for Guidance ({data.ecosystemProjects.length})
          </h2>
          {data.ecosystemProjects.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--text-muted)]">
              No ecosystem projects available right now.
            </p>
          ) : (
            data.ecosystemProjects.map((p) => (
              <div
                key={p.id}
                className="ll-card-elevated flex items-center justify-between p-4 text-xs"
              >
                <div>
                  <div className="text-sm font-semibold">{p.title}</div>
                  <div className="text-[var(--text-muted)]">
                    {p.industry} · {p.stage} · Readiness {p.readiness_score}%
                  </div>
                </div>
                <Link
                  href={`/projects/${p.id}`}
                  className="ll-btn-secondary rounded-xl px-3 py-1.5 font-medium"
                >
                  Review
                </Link>
              </div>
            ))
          )}
        </div>

        <form onSubmit={submitFeedback} className="ll-card space-y-4 p-6 lg:col-span-5">
          <h2 className="text-base font-semibold">Submit Mentor Feedback</h2>
          <select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            className="ll-input w-full px-3 py-2 text-xs"
          >
            {data.ecosystemProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="ll-input w-full px-3 py-2 text-xs"
          >
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>
                Rating: {r} / 5
              </option>
            ))}
          </select>
          <textarea
            required
            minLength={5}
            rows={4}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Actionable mentor guidance on product, validation, or GTM..."
            className="ll-input w-full px-3 py-2 text-xs"
          />
          {msg && <p className="text-xs text-emerald-400">{msg}</p>}
          <button type="submit" className="ll-btn-primary w-full rounded-xl px-4 py-2 text-xs">
            Publish Feedback
          </button>
        </form>
      </div>
    </div>
  );
}

function InvestorDashboard({ data }: { data: DashboardBundle }) {
  const [interests, setInterests] = useState(data.investorInterests);

  const trackStage = async (projectId: string, stage: string) => {
    const res = await fetch("/api/investor/interest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: projectId, pipeline_stage: stage }),
    });
    const json = await res.json();
    if (res.ok && json.interest) {
      setInterests((prev) => {
        const without = prev.filter((i) => i.project_id !== projectId);
        return [...without, json.interest];
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Investor Deal Pipeline</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Review live startup Trust &amp; Readiness scores, permitted reports, and track diligence.
        </p>
      </div>

      {/* Pipeline columns matching frame_009.png */}
      <div className="grid gap-4 md:grid-cols-4">
        {(["screening", "diligence", "term_sheet", "closed"] as const).map((col) => {
          const items = interests.filter((i) => i.pipeline_stage === col);
          return (
            <div key={col} className="ll-card space-y-2.5 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                {col.replace("_", " ")} ({items.length})
              </div>
              {items.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--border-subtle)] p-4 text-center text-xs text-[var(--text-muted)]">
                  Empty
                </div>
              ) : (
                items.map((item) => {
                  const proj = data.ecosystemProjects.find((p) => p.id === item.project_id);
                  return (
                    <Link
                      key={item.id}
                      href={`/projects/${item.project_id}`}
                      className="ll-card-elevated block px-3 py-2 text-xs font-semibold"
                    >
                      {proj?.title || "Startup"}
                    </Link>
                  );
                })
              )}
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.ecosystemProjects.map((p) => (
          <div key={p.id} className="ll-card space-y-3 p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-semibold">{p.title}</div>
                <div className="text-xs text-[var(--text-muted)]">
                  {p.industry} · {p.stage}
                </div>
              </div>
              <Bookmark size={15} className="text-[var(--text-muted)]" />
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span>Trust</span>
                <span className="font-semibold text-emerald-400">{p.trust_score}</span>
              </div>
              <div className="flex justify-between">
                <span>Readiness</span>
                <span className="font-semibold text-emerald-400">{p.readiness_score}%</span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2">
              <select
                value={interests.find((i) => i.project_id === p.id)?.pipeline_stage || ""}
                onChange={(e) => e.target.value && trackStage(p.id, e.target.value)}
                className="ll-input flex-1 px-2.5 py-1.5 text-xs"
              >
                <option value="">Express interest...</option>
                <option value="screening">Screening</option>
                <option value="diligence">Diligence</option>
                <option value="term_sheet">Term Sheet</option>
                <option value="closed">Closed</option>
              </select>
              <Link
                href={`/projects/${p.id}`}
                className="ll-btn-primary rounded-xl px-3 py-1.5 text-xs"
              >
                Inspect
              </Link>
            </div>
          </div>
        ))}
      </div>

      {data.publicReports.length > 0 && (
        <div className="ll-card p-6">
          <h2 className="mb-3 text-base font-semibold">Permitted Investor Reports</h2>
          <div className="space-y-2">
            {data.publicReports.map((r) => (
              <div key={r.id} className="ll-card-elevated flex justify-between px-4 py-2.5 text-xs">
                <span className="font-medium">{r.title}</span>
                <span className="text-[var(--text-muted)]">
                  {new Date(r.created_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AdminOverviewCard({ data }: { data: DashboardBundle }) {
  return (
    <div className="ll-card space-y-4 p-6">
      <div className="flex items-center gap-2 text-lg font-bold">
        <Shield className="text-emerald-400" size={20} />
        Administrator Console
      </div>
      <p className="text-sm text-[var(--text-secondary)]">
        Manage user roles, project moderation, abuse reports, and AI usage metrics.
      </p>
      <div className="flex gap-3">
        <Link href="/admin" className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs">
          <Users size={14} />
          Open Admin Moderation Panel
        </Link>
        <Link href="/discover" className="ll-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs">
          <CheckCircle2 size={14} />
          Browse Ecosystem ({data.ecosystemProjects.length} projects)
        </Link>
      </div>
    </div>
  );
}

function StatChip({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2">
      <div className="text-[10px] text-[var(--text-muted)]">{label}</div>
      <div className="text-sm font-bold text-[var(--text-primary)]">{value}</div>
    </div>
  );
}
