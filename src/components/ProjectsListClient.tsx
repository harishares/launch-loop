"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, Plus, Rocket } from "lucide-react";
import type { Project } from "@/types/launchloop";

export function ProjectsListClient({ initialProjects }: { initialProjects: Project[] }) {
  const [projects, setProjects] = useState(initialProjects);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [industry, setIndustry] = useState("Healthtech");
  const [stage, setStage] = useState<Project["stage"]>("idea");
  const [problem, setProblem] = useState("");
  const [solution, setSolution] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [businessModel, setBusinessModel] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("React, Python, UI/UX, Digital Marketing");
  const [techStack, setTechStack] = useState("Next.js, Supabase, TypeScript");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          tagline,
          industry,
          stage,
          problem_statement: problem,
          proposed_solution: solution,
          target_audience: targetAudience,
          business_model: businessModel,
          required_skills: requiredSkills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          tech_stack: techStack
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          seed_journey_milestones: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create project");
      setProjects((prev) => [json.project, ...prev]);
      setShowCreate(false);
      setTitle("");
      setTagline("");
      setProblem("");
      setSolution("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create project");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projects &amp; Project DNA</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage startup ventures, open team positions, tasks, milestones, and contributions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="ll-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm"
        >
          <Plus size={16} />
          <span>New Project</span>
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="ll-card space-y-4 p-6">
          <h2 className="text-base font-semibold">Create Project &amp; Initialize Project DNA</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Project title"
              className="ll-input px-3 py-2 text-sm sm:col-span-2"
            />
            <input
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="Industry"
              className="ll-input px-3 py-2 text-sm"
            />
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as Project["stage"])}
              className="ll-input px-3 py-2 text-sm"
            >
              <option value="idea">Idea</option>
              <option value="validation">Validation</option>
              <option value="prototype">Prototype</option>
              <option value="mvp">MVP</option>
              <option value="pre-seed">Pre-seed</option>
              <option value="seed">Seed</option>
            </select>
          </div>

          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="One-line tagline"
            className="ll-input w-full px-3 py-2 text-sm"
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <textarea
              required
              minLength={10}
              rows={3}
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              placeholder="Problem being solved..."
              className="ll-input px-3 py-2 text-sm"
            />
            <textarea
              required
              minLength={10}
              rows={3}
              value={solution}
              onChange={(e) => setSolution(e.target.value)}
              placeholder="Proposed solution..."
              className="ll-input px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="Target audience"
              className="ll-input px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={businessModel}
              onChange={(e) => setBusinessModel(e.target.value)}
              placeholder="Business model (e.g. B2B SaaS subscription)"
              className="ll-input px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={requiredSkills}
              onChange={(e) => setRequiredSkills(e.target.value)}
              placeholder="Required skills (comma-separated)"
              className="ll-input px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={techStack}
              onChange={(e) => setTechStack(e.target.value)}
              placeholder="Tech stack (comma-separated)"
              className="ll-input px-3 py-2 text-sm"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="ll-btn-secondary rounded-xl px-4 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="ll-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs"
            >
              {creating && <Loader2 size={14} className="animate-spin" />}
              <span>Create Project &amp; 12-Stage Roadmap</span>
            </button>
          </div>
        </form>
      )}

      {projects.length === 0 ? (
        <div className="ll-card p-12 text-center">
          <Rocket className="mx-auto h-10 w-10 text-emerald-400" />
          <h2 className="mt-3 text-base font-semibold">No projects yet</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Create your first startup project to publish Project DNA, recruit teammates, and track
            your 12-stage Startup Journey.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((p) => (
            <Link
              key={p.id}
              href={`/projects/${p.id}`}
              className="ll-card group flex flex-col justify-between p-6 transition hover:border-[var(--border-emerald)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-lg font-semibold group-hover:text-emerald-400">
                    {p.title}
                  </span>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                    Trust {p.trust_score} · Readiness {p.readiness_score}%
                  </span>
                </div>
                <div className="mt-1 text-xs capitalize text-[var(--text-muted)]">
                  {p.stage} · {p.industry}
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-[var(--text-secondary)]">
                  {p.problem_statement}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-emerald-400">
                <span>Open Project Workspace</span>
                <ArrowRight size={14} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
