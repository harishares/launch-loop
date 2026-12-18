"use client";

import React, { useState } from "react";
import { Award, CheckCircle2, Loader2, Play, RotateCcw } from "lucide-react";

const SKILL_OPTIONS = [
  { slug: "html", label: "HTML" },
  { slug: "css", label: "CSS" },
  { slug: "javascript", label: "JavaScript" },
  { slug: "python", label: "Python" },
  { slug: "sql", label: "SQL" },
  { slug: "react", label: "React" },
  { slug: "ui_ux", label: "UI/UX" },
  { slug: "digital_marketing", label: "Digital Marketing" },
] as const;

interface AssessmentRow {
  id: string;
  skill_slug: string;
  challenge_title: string;
  challenge_prompt: string;
  broken_artifact: string | null;
  user_submission: string | null;
  user_explanation: string | null;
  status: string;
  score: number | null;
  passed: boolean;
  assessment_feedback: {
    strengths?: string[];
    weaknesses?: string[];
    learning_activities?: string[];
    summary_feedback?: string;
    rubric?: Record<string, number>;
  } | null;
}

export function SkillProofClient({
  initialAssessments,
}: {
  initialAssessments: AssessmentRow[];
}) {
  const [assessments, setAssessments] = useState(initialAssessments);
  const [selectedSkill, setSelectedSkill] = useState<string>("html");
  const [active, setActive] = useState<AssessmentRow | null>(initialAssessments[0] || null);
  const [submission, setSubmission] = useState(active?.broken_artifact || "");
  const [explanation, setExplanation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateTask = async () => {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/skillproof", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "generate", skill_slug: selectedSkill }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error || "Could not generate task");
      return;
    }
    setAssessments((prev) => [json.assessment, ...prev]);
    setActive(json.assessment);
    setSubmission(json.assessment.broken_artifact || "");
    setExplanation("");
  };

  const submitSolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    setLoading(true);
    setError(null);
    const res = await fetch("/api/skillproof", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "submit",
        assessment_id: active.id,
        user_submission: submission,
        user_explanation: explanation,
      }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error || "Assessment failed");
      return;
    }
    setAssessments((prev) =>
      prev.map((a) => (a.id === json.assessment.id ? json.assessment : a))
    );
    setActive(json.assessment);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">SkillProof — Optional Skill Verification</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Optional practical challenges. Passing updates your Individual DNA with
            evidence-backed &ldquo;Practically Verified&rdquo; status. User code is evaluated
            statically—never executed on the server.
          </p>
        </div>
      </div>

      {/* Skill selector */}
      <div className="ll-card flex flex-wrap items-center gap-2 p-4">
        {SKILL_OPTIONS.map((sk) => (
          <button
            key={sk.slug}
            type="button"
            onClick={() => setSelectedSkill(sk.slug)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              selectedSkill === sk.slug ? "ll-btn-primary" : "ll-btn-secondary"
            }`}
          >
            {sk.label}
          </button>
        ))}
        <button
          type="button"
          disabled={loading}
          onClick={generateTask}
          className="ll-btn-primary ml-auto inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
          <span>Generate Practical Task</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Past Assessments */}
        <div className="ll-card space-y-2 p-4 lg:col-span-4">
          <h2 className="text-sm font-semibold">Your SkillProof History</h2>
          {assessments.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)]">
              No SkillProof attempts yet. Pick any skill above to begin.
            </p>
          ) : (
            assessments.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  setActive(a);
                  setSubmission(a.user_submission || a.broken_artifact || "");
                  setExplanation(a.user_explanation || "");
                }}
                className={`w-full rounded-xl border p-3 text-left text-xs transition ${
                  active?.id === a.id
                    ? "border-[var(--border-emerald)] bg-[var(--bg-surface-hover)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold uppercase text-emerald-400">{a.skill_slug}</span>
                  {a.score !== null && (
                    <span className={a.passed ? "text-emerald-300 font-bold" : "text-amber-300"}>
                      {a.score}/100
                    </span>
                  )}
                </div>
                <div className="mt-1 truncate font-medium">{a.challenge_title}</div>
              </button>
            ))
          )}
        </div>

        {/* Workspace */}
        <div className="ll-card space-y-4 p-6 lg:col-span-8">
          {!active ? (
            <div className="py-16 text-center text-sm text-[var(--text-secondary)]">
              <Award className="mx-auto mb-2 h-8 w-8 text-emerald-400" />
              Select a skill and click &ldquo;Generate Practical Task&rdquo; to verify your craft.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase text-emerald-400">
                    {active.skill_slug} challenge
                  </span>
                  <h2 className="text-lg font-bold">{active.challenge_title}</h2>
                </div>
                {active.status === "assessed" && (
                  <button
                    type="button"
                    onClick={generateTask}
                    className="ll-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs"
                  >
                    <RotateCcw size={13} />
                    Reassess
                  </button>
                )}
              </div>

              <p className="text-sm text-[var(--text-secondary)]">{active.challenge_prompt}</p>

              {active.broken_artifact && (
                <div>
                  <div className="mb-1 text-xs font-semibold text-[var(--text-muted)]">
                    Provided Broken / Starter Artifact
                  </div>
                  <pre className="max-h-56 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-black/40 p-3 text-xs text-emerald-200">
                    {active.broken_artifact}
                  </pre>
                </div>
              )}

              <form onSubmit={submitSolution} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Your Corrected Solution / Deliverable
                  </label>
                  <textarea
                    required
                    minLength={10}
                    rows={8}
                    value={submission}
                    onChange={(e) => setSubmission(e.target.value)}
                    className="ll-input w-full p-3 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    Explanation of Bugs Found &amp; Fixes Applied
                  </label>
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    value={explanation}
                    onChange={(e) => setExplanation(e.target.value)}
                    placeholder="Explain what was broken and why your fix resolves it..."
                    className="ll-input w-full p-3 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="ll-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
                >
                  {loading && <Loader2 size={14} className="animate-spin" />}
                  Submit for SkillProof Assessment
                </button>
              </form>

              {active.status === "assessed" && active.assessment_feedback && (
                <div className="ll-card-elevated space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <CheckCircle2
                        size={16}
                        className={active.passed ? "text-emerald-400" : "text-amber-400"}
                      />
                      Score: {active.score}/100 —{" "}
                      {active.passed
                        ? "Practically Verified (Individual DNA Updated)"
                        : "Needs Further Review"}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {active.assessment_feedback.summary_feedback}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3 text-xs">
                    <div>
                      <div className="font-semibold text-emerald-400">Strengths</div>
                      <ul className="mt-1 space-y-1 text-[var(--text-secondary)]">
                        {(active.assessment_feedback.strengths || []).map((s, i) => (
                          <li key={i}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="font-semibold text-amber-300">Weaknesses</div>
                      <ul className="mt-1 space-y-1 text-[var(--text-secondary)]">
                        {(active.assessment_feedback.weaknesses || []).map((w, i) => (
                          <li key={i}>• {w}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="font-semibold text-sky-300">Next Learning Activities</div>
                      <ul className="mt-1 space-y-1 text-[var(--text-secondary)]">
                        {(active.assessment_feedback.learning_activities || []).map((l, i) => (
                          <li key={i}>• {l}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
