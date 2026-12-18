"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardList,
  Dna,
  Flame,
  Loader2,
  MessageSquare,
  Plus,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { CircularGauge } from "@/components/CircularGauge";
import type { Project, ProjectPosition } from "@/types/launchloop";

interface MemberRow {
  id: string;
  user_id: string;
  member_role: string;
  title: string | null;
  profiles: {
    id: string;
    full_name: string | null;
    headline: string | null;
    primary_role: string;
  } | null;
}

interface MilestoneRow {
  id: string;
  stage_number: number | null;
  title: string;
  description: string | null;
  checklist: { id: string; label: string; done: boolean }[];
  status: string;
}

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  assignee_id: string | null;
  priority: string;
  status: "todo" | "in_progress" | "review" | "done";
  due_date: string | null;
}

interface ApplicationRow {
  id: string;
  applicant_id: string;
  cover_note: string;
  match_score: number | null;
  status: string;
  profiles: {
    id: string;
    full_name: string | null;
    headline: string | null;
    primary_role: string;
  } | null;
}

interface ContributionRow {
  id: string;
  contribution_type: string;
  title: string;
  description: string | null;
  points: number;
  created_at: string;
  profiles: { full_name: string | null } | null;
}

export function ProjectWorkspaceClient({
  initialProject,
  initialPositions,
  initialMembers,
  initialMilestones,
  initialTasks,
  initialApplications,
  initialContributions,
  currentUserId,
}: {
  initialProject: Project;
  initialPositions: ProjectPosition[];
  initialMembers: MemberRow[];
  initialMilestones: MilestoneRow[];
  initialTasks: TaskRow[];
  initialApplications: ApplicationRow[];
  initialContributions: ContributionRow[];
  currentUserId: string;
}) {
  const router = useRouter();
  const isOwner = initialProject.owner_id === currentUserId;
  const isMember = isOwner || initialMembers.some((m) => m.user_id === currentUserId);

  const [tab, setTab] = useState<"overview" | "tasks" | "milestones" | "team" | "contributions">(
    "overview"
  );
  const [project, setProject] = useState(initialProject);
  const [positions, setPositions] = useState(initialPositions);
  const [members, setMembers] = useState(initialMembers);
  const [milestones, setMilestones] = useState(initialMilestones);
  const [tasks, setTasks] = useState(initialTasks);
  const [applications, setApplications] = useState(initialApplications);
  const [contributions, setContributions] = useState(initialContributions);
  const [notice, setNotice] = useState<string | null>(null);

  // Task creation
  const [taskTitle, setTaskTitle] = useState("");
  const [taskPriority, setTaskPriority] = useState<"low" | "medium" | "high" | "urgent">("medium");
  const [taskAssignee, setTaskAssignee] = useState("");

  // Position creation
  const [posTitle, setPosTitle] = useState("");
  const [posSkills, setPosSkills] = useState("");
  const [posDesc, setPosDesc] = useState("");

  // Contribution logging
  const [contribTitle, setContribTitle] = useState("");
  const [contribType, setContribType] = useState("code");
  const [contribSkill, setContribSkill] = useState("");

  // AI workspace launch
  const [launchingAi, setLaunchingAi] = useState(false);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const res = await fetch(`/api/projects/${project.id}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: taskTitle.trim(),
        priority: taskPriority,
        assignee_id: taskAssignee || null,
      }),
    });
    const json = await res.json();
    if (res.ok && json.task) {
      setTasks((prev) => [json.task, ...prev]);
      setTaskTitle("");
    }
  };

  const updateTaskStatus = async (taskId: string, status: TaskRow["status"]) => {
    const res = await fetch(`/api/projects/${project.id}/tasks`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task_id: taskId, status }),
    });
    const json = await res.json();
    if (res.ok && json.task) {
      setTasks((prev) => prev.map((t) => (t.id === taskId ? json.task : t)));
    }
  };

  const toggleChecklistItem = async (milestone: MilestoneRow, itemId: string) => {
    const updatedChecklist = milestone.checklist.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    const doneCount = updatedChecklist.filter((i) => i.done).length;
    const newStatus =
      doneCount === updatedChecklist.length
        ? "completed"
        : doneCount > 0
          ? "in_progress"
          : "not_started";

    const res = await fetch(`/api/projects/${project.id}/milestones`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        milestone_id: milestone.id,
        checklist: updatedChecklist,
        status: newStatus,
      }),
    });
    const json = await res.json();
    if (res.ok && json.milestone) {
      setMilestones((prev) => prev.map((m) => (m.id === milestone.id ? json.milestone : m)));
    }
  };

  const handleCreatePosition = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/projects/${project.id}/positions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: posTitle,
        required_skills: posSkills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        description: posDesc,
      }),
    });
    const json = await res.json();
    if (res.ok && json.position) {
      setPositions((prev) => [...prev, json.position]);
      setPosTitle("");
      setPosSkills("");
      setPosDesc("");
      setNotice("Position published to Discover & Project DNA.");
    }
  };

  const reviewApplication = async (appId: string, status: "accepted" | "rejected") => {
    const res = await fetch(`/api/projects/${project.id}/applications`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ application_id: appId, status }),
    });
    const json = await res.json();
    if (res.ok) {
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status } : a))
      );
      if (status === "accepted") {
        const target = applications.find((a) => a.id === appId);
        if (target?.profiles) {
          setMembers((prev) => [
            ...prev,
            {
              id: appId,
              user_id: target.applicant_id,
              member_role: "member",
              title: "Team Member",
              profiles: target.profiles,
            },
          ]);
        }
      }
      setNotice(`Application ${status}.`);
    }
  };

  const handleLogContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/projects/${project.id}/contributions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: contribTitle,
        contribution_type: contribType,
        skill_demonstrated: contribSkill || undefined,
      }),
    });
    const json = await res.json();
    if (res.ok && json.contribution) {
      setContributions((prev) => [json.contribution, ...prev]);
      setContribTitle("");
      setContribSkill("");
      setNotice("Contribution recorded and Individual DNA updated.");
    }
  };

  const openProjectChat = async () => {
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "project_group",
        project_id: project.id,
        title: `${project.title} Team`,
      }),
    });
    const json = await res.json();
    if (res.ok && json.conversation) {
      router.push(`/messages?c=${json.conversation.id}`);
    }
  };

  const sendToStartupEngine = async () => {
    setLaunchingAi(true);
    const res = await fetch("/api/startup-engine/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        project_id: project.id,
        name: project.title,
        product_type: "saas",
        idea_summary: project.tagline || project.proposed_solution,
        problem: project.problem_statement,
        solution: project.proposed_solution,
        target_customer: project.target_audience || "",
        business_model: project.business_model || "",
        stage: project.stage,
      }),
    });
    const json = await res.json();
    setLaunchingAi(false);
    if (res.ok && json.workspace) {
      router.push(`/startup-engine?w=${json.workspace.id}`);
    }
  };

  const saveDnaVisibility = async (visibility: Project["visibility"]) => {
    const res = await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visibility }),
    });
    const json = await res.json();
    if (res.ok && json.project) {
      setProject(json.project);
      setNotice(`Visibility updated to ${visibility}.`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">{project.title}</h1>
            <span className="rounded-full border border-[var(--border-emerald)] bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-300">
              {project.stage}
            </span>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {project.industry} · {members.length} team member{members.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isMember && (
            <button
              type="button"
              onClick={openProjectChat}
              className="ll-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium"
            >
              <MessageSquare size={14} />
              <span>Team Chat</span>
            </button>
          )}
          {isOwner && (
            <button
              type="button"
              disabled={launchingAi}
              onClick={sendToStartupEngine}
              className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              {launchingAi ? <Loader2 size={14} className="animate-spin" /> : <Flame size={14} />}
              <span>Analyze in AI Startup Engine</span>
            </button>
          )}
        </div>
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

      {/* Workspace Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
        {[
          { id: "overview", label: "Project DNA", icon: Dna },
          { id: "tasks", label: `Tasks (${tasks.length})`, icon: ClipboardList },
          { id: "milestones", label: `Milestones (${milestones.length})`, icon: Sparkles },
          { id: "team", label: `Team & Positions (${positions.length})`, icon: Users },
          { id: "contributions", label: `Contributions (${contributions.length})`, icon: Trophy },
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

      {tab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="ll-card space-y-5 p-6 lg:col-span-8">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Problem Statement
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                {project.problem_statement}
              </p>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Proposed Solution
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                {project.proposed_solution}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="ll-card-elevated p-4">
                <div className="text-xs font-medium text-[var(--text-muted)]">Target Audience</div>
                <div className="mt-1 text-sm">{project.target_audience || "Not specified yet"}</div>
              </div>
              <div className="ll-card-elevated p-4">
                <div className="text-xs font-medium text-[var(--text-muted)]">Business Model</div>
                <div className="mt-1 text-sm">{project.business_model || "Not specified yet"}</div>
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-[var(--text-muted)]">Required Skills</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(project.required_skills || []).map((s) => (
                  <span
                    key={s}
                    className="rounded-lg border border-[var(--border-emerald)] bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-4">
            <div className="ll-card flex items-center justify-around p-6">
              <CircularGauge value={project.trust_score} label="Trust" size={118} />
              <CircularGauge value={project.readiness_score} label="Readiness" size={118} />
            </div>

            {isOwner && (
              <div className="ll-card space-y-2 p-5">
                <label className="text-xs font-semibold text-[var(--text-secondary)]">
                  Startup Visibility
                </label>
                <select
                  value={project.visibility}
                  onChange={(e) => saveDnaVisibility(e.target.value as Project["visibility"])}
                  className="ll-input w-full px-3 py-2 text-sm"
                >
                  <option value="public">Public</option>
                  <option value="ecosystem">Ecosystem members</option>
                  <option value="private">Private (team only)</option>
                </select>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "tasks" && (
        <div className="space-y-6">
          {isMember && (
            <form onSubmit={handleCreateTask} className="ll-card flex flex-wrap gap-3 p-4">
              <input
                type="text"
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="New task title..."
                className="ll-input min-w-[220px] flex-1 px-3 py-2 text-sm"
              />
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as typeof taskPriority)}
                className="ll-input px-3 py-2 text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
              <select
                value={taskAssignee}
                onChange={(e) => setTaskAssignee(e.target.value)}
                className="ll-input px-3 py-2 text-sm"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.profiles?.full_name || m.member_role}
                  </option>
                ))}
              </select>
              <button type="submit" className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs">
                <Plus size={14} /> Add Task
              </button>
            </form>
          )}

          <div className="grid gap-4 md:grid-cols-4">
            {(["todo", "in_progress", "review", "done"] as const).map((col) => {
              const colTasks = tasks.filter((t) => t.status === col);
              return (
                <div key={col} className="ll-card space-y-3 p-4">
                  <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    <span>{col.replace("_", " ")}</span>
                    <span>{colTasks.length}</span>
                  </div>
                  {colTasks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[var(--border-subtle)] p-4 text-center text-xs text-[var(--text-muted)]">
                      Empty
                    </div>
                  ) : (
                    colTasks.map((t) => (
                      <div key={t.id} className="ll-card-elevated space-y-2 p-3">
                        <div className="text-sm font-medium">{t.title}</div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="capitalize text-emerald-400">{t.priority}</span>
                          {isMember && (
                            <select
                              value={t.status}
                              onChange={(e) =>
                                updateTaskStatus(t.id, e.target.value as TaskRow["status"])
                              }
                              className="ll-input px-1.5 py-0.5 text-[11px]"
                            >
                              <option value="todo">To do</option>
                              <option value="in_progress">In progress</option>
                              <option value="review">Review</option>
                              <option value="done">Done</option>
                            </select>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "milestones" && (
        <div className="space-y-4">
          {milestones.length === 0 ? (
            <div className="ll-card p-8 text-center text-sm text-[var(--text-secondary)]">
              No milestones recorded yet.
            </div>
          ) : (
            milestones.map((m) => {
              const done = m.checklist.filter((c) => c.done).length;
              const pct = m.checklist.length > 0 ? Math.round((done / m.checklist.length) * 100) : 0;
              return (
                <div key={m.id} className="ll-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold">
                        {m.stage_number ? `${m.stage_number}. ` : ""}
                        {m.title}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {done}/{m.checklist.length} items complete · {m.status.replace("_", " ")}
                      </div>
                    </div>
                    <span className="text-sm font-bold text-emerald-400">{pct}%</span>
                  </div>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/30">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {m.checklist.map((item) => (
                      <label
                        key={item.id}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs"
                      >
                        <input
                          type="checkbox"
                          disabled={!isMember}
                          checked={item.done}
                          onChange={() => toggleChecklistItem(m, item.id)}
                          className="accent-emerald-400"
                        />
                        <span className={item.done ? "line-through text-[var(--text-muted)]" : ""}>
                          {item.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "team" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <div className="ll-card p-5">
              <h2 className="mb-3 text-base font-semibold">Active Team ({members.length})</h2>
              <div className="space-y-2.5">
                {members.map((m) => (
                  <div
                    key={m.id}
                    className="ll-card-elevated flex items-center justify-between px-4 py-3 text-sm"
                  >
                    <div>
                      <div className="font-medium">
                        {m.profiles?.full_name || "Team Member"}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {m.title || m.profiles?.primary_role}
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] capitalize text-emerald-300">
                      {m.member_role}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {isOwner && applications.length > 0 && (
              <div className="ll-card p-5">
                <h2 className="mb-3 text-base font-semibold">Incoming Applications</h2>
                <div className="space-y-3">
                  {applications.map((app) => (
                    <div key={app.id} className="ll-card-elevated space-y-2 p-4 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">
                          {app.profiles?.full_name || "Applicant"}
                        </span>
                        {app.match_score !== null && (
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                            {app.match_score}% match
                          </span>
                        )}
                      </div>
                      <p className="text-[var(--text-secondary)]">{app.cover_note}</p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="capitalize text-[var(--text-muted)]">
                          Status: {app.status}
                        </span>
                        {app.status === "pending" && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => reviewApplication(app.id, "rejected")}
                              className="ll-btn-secondary rounded-lg px-3 py-1"
                            >
                              Decline
                            </button>
                            <button
                              type="button"
                              onClick={() => reviewApplication(app.id, "accepted")}
                              className="ll-btn-primary rounded-lg px-3 py-1"
                            >
                              Accept
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4 lg:col-span-6">
            {isOwner && (
              <form onSubmit={handleCreatePosition} className="ll-card space-y-3 p-5">
                <h2 className="text-base font-semibold">Publish Open Position</h2>
                <input
                  type="text"
                  required
                  value={posTitle}
                  onChange={(e) => setPosTitle(e.target.value)}
                  placeholder="Role title (e.g. Frontend React Developer)"
                  className="ll-input w-full px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={posSkills}
                  onChange={(e) => setPosSkills(e.target.value)}
                  placeholder="Required skills (comma-separated)"
                  className="ll-input w-full px-3 py-2 text-sm"
                />
                <textarea
                  required
                  minLength={5}
                  rows={2}
                  value={posDesc}
                  onChange={(e) => setPosDesc(e.target.value)}
                  placeholder="Responsibilities & commitment..."
                  className="ll-input w-full px-3 py-2 text-sm"
                />
                <button type="submit" className="ll-btn-primary rounded-xl px-4 py-2 text-xs">
                  Publish Position
                </button>
              </form>
            )}

            <div className="ll-card p-5">
              <h2 className="mb-3 text-base font-semibold">Open Positions</h2>
              {positions.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">No open positions published.</p>
              ) : (
                <div className="space-y-2.5">
                  {positions.map((pos) => (
                    <div key={pos.id} className="ll-card-elevated p-3.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{pos.title}</span>
                        <span className="capitalize text-emerald-400">{pos.status}</span>
                      </div>
                      <p className="mt-1 text-[var(--text-secondary)]">{pos.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "contributions" && (
        <div className="space-y-4">
          {isMember && (
            <form onSubmit={handleLogContribution} className="ll-card flex flex-wrap gap-3 p-4">
              <input
                type="text"
                required
                value={contribTitle}
                onChange={(e) => setContribTitle(e.target.value)}
                placeholder="Contribution (e.g. Built Stripe webhook handler)"
                className="ll-input min-w-[220px] flex-1 px-3 py-2 text-sm"
              />
              <select
                value={contribType}
                onChange={(e) => setContribType(e.target.value)}
                className="ll-input px-3 py-2 text-sm"
              >
                <option value="code">Code</option>
                <option value="design">Design</option>
                <option value="marketing">Marketing</option>
                <option value="research">Research</option>
                <option value="operations">Operations</option>
              </select>
              <input
                type="text"
                value={contribSkill}
                onChange={(e) => setContribSkill(e.target.value)}
                placeholder="Skill demonstrated (optional)"
                className="ll-input px-3 py-2 text-sm"
              />
              <button type="submit" className="ll-btn-primary rounded-xl px-4 py-2 text-xs">
                Log Contribution (+15 pts)
              </button>
            </form>
          )}

          <div className="ll-card p-5">
            {contributions.length === 0 ? (
              <p className="text-center text-sm text-[var(--text-secondary)]">
                No contributions logged yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {contributions.map((c) => (
                  <div
                    key={c.id}
                    className="ll-card-elevated flex items-center justify-between px-4 py-3 text-sm"
                  >
                    <div>
                      <div className="font-medium">{c.title}</div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {c.profiles?.full_name || "Member"} · {c.contribution_type}
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                      +{c.points} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
