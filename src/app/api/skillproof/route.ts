import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";
import {
  AiNotConfiguredError,
  AiRateLimitError,
  extractJsonObject,
  invokeServerAi,
} from "@/lib/ai/orchestrator";

const generateSchema = z.object({
  action: z.literal("generate"),
  skill_slug: z.enum([
    "html",
    "css",
    "javascript",
    "python",
    "sql",
    "react",
    "ui_ux",
    "digital_marketing",
  ]),
});

const submitSchema = z.object({
  action: z.literal("submit"),
  assessment_id: z.string().uuid(),
  user_submission: z.string().min(10).max(12000),
  user_explanation: z.string().min(10).max(3000),
});

const SKILL_DISPLAY: Record<string, { label: string; category: "technical" | "creative" | "business" }> = {
  html: { label: "HTML", category: "technical" },
  css: { label: "CSS", category: "technical" },
  javascript: { label: "JavaScript", category: "technical" },
  python: { label: "Python", category: "technical" },
  sql: { label: "SQL", category: "technical" },
  react: { label: "React", category: "technical" },
  ui_ux: { label: "UI/UX Design", category: "creative" },
  digital_marketing: { label: "Digital Marketing", category: "business" },
};

export async function GET() {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data } = await supabase
    .from("skillproof_assessments")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return NextResponse.json({ assessments: data || [] });
}

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);

  if (body?.action === "generate") {
    const parsed = generateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid skill_slug" }, { status: 400 });
    const skillInfo = SKILL_DISPLAY[parsed.data.skill_slug];

    try {
      const aiRes = await invokeServerAi({
        supabase,
        userId: user.id,
        agentName: "SkillProofGenerator",
        systemPrompt: `You are LaunchLoop's SkillProof Practical Challenge Generator.
Create a realistic, practical debugging/fixing or applied challenge for the requested skill.
For HTML/CSS/JS/React/Python/SQL: provide a broken artifact containing 3-5 realistic bugs (semantic, accessibility, logic, query, or security issues) for the candidate to fix.
For UI/UX or Digital Marketing: provide a flawed landing page / funnel / campaign brief for the candidate to diagnose and redesign.
Return valid JSON:
{
  "challenge_title": string,
  "challenge_prompt": string,
  "broken_artifact": string
}`,
        userPrompt: `Generate a SkillProof practical task for: ${skillInfo.label}`,
        jsonMode: true,
      });

      const task = extractJsonObject<{
        challenge_title: string;
        challenge_prompt: string;
        broken_artifact: string;
      }>(aiRes.text);

      const { data: saved, error } = await supabase
        .from("skillproof_assessments")
        .insert({
          user_id: user.id,
          skill_slug: parsed.data.skill_slug,
          challenge_title: task.challenge_title,
          challenge_prompt: task.challenge_prompt,
          broken_artifact: task.broken_artifact,
          status: "generated",
        })
        .select("*")
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ assessment: saved }, { status: 201 });
    } catch (err) {
      if (err instanceof AiNotConfiguredError) {
        return NextResponse.json({ error: err.message, code: "AI_NOT_CONFIGURED" }, { status: 503 });
      }
      if (err instanceof AiRateLimitError) {
        return NextResponse.json({ error: err.message, code: "RATE_LIMITED" }, { status: 429 });
      }
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to generate challenge" },
        { status: 502 }
      );
    }
  }

  if (body?.action === "submit") {
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide both your solution and an explanation (min 10 chars each)." },
        { status: 400 }
      );
    }

    const { data: existing } = await supabase
      .from("skillproof_assessments")
      .select("*")
      .eq("id", parsed.data.assessment_id)
      .eq("user_id", user.id)
      .single();

    if (!existing) return NextResponse.json({ error: "Assessment not found" }, { status: 404 });
    const skillInfo = SKILL_DISPLAY[existing.skill_slug];

    try {
      // Security: Never execute untrusted user code on the server; evaluate statically via AI rubric.
      const evalRes = await invokeServerAi({
        supabase,
        userId: user.id,
        agentName: "SkillAssessment",
        systemPrompt: `You are LaunchLoop's Skill Assessment Agent.
Evaluate the candidate's submission statically (never assume execution) across:
- Understanding
- Problem-solving
- Practical execution
- Code/artifact quality
- Explanation clarity
Pass threshold: score >= 70. Be strict and evidence-based.
Return valid JSON:
{
  "score": number (0-100),
  "passed": boolean,
  "rubric": {
    "understanding": number,
    "problem_solving": number,
    "practical_execution": number,
    "quality": number,
    "explanation": number
  },
  "strengths": string[],
  "weaknesses": string[],
  "learning_activities": string[],
  "summary_feedback": string
}`,
        userPrompt: `SKILL: ${skillInfo.label}
CHALLENGE: ${existing.challenge_title}
PROMPT: ${existing.challenge_prompt}
BROKEN ARTIFACT:\n${existing.broken_artifact}

CANDIDATE SUBMISSION:\n${parsed.data.user_submission}

CANDIDATE EXPLANATION:\n${parsed.data.user_explanation}`,
        jsonMode: true,
      });

      const evaluation = extractJsonObject<{
        score: number;
        passed: boolean;
        rubric: Record<string, number>;
        strengths: string[];
        weaknesses: string[];
        learning_activities: string[];
        summary_feedback: string;
      }>(evalRes.text);

      const passed = Boolean(evaluation.passed && evaluation.score >= 70);

      const { data: updated, error } = await supabase
        .from("skillproof_assessments")
        .update({
          user_submission: parsed.data.user_submission,
          user_explanation: parsed.data.user_explanation,
          status: "assessed",
          score: Math.max(0, Math.min(100, Math.round(evaluation.score))),
          passed,
          assessment_feedback: evaluation,
        })
        .eq("id", existing.id)
        .eq("user_id", user.id)
        .select("*")
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      // Update Individual DNA ONLY with clear evidence!
      await supabase.from("individual_dna_skills").upsert(
        {
          user_id: user.id,
          skill_name: skillInfo.label,
          category: skillInfo.category,
          tier: passed ? "practically_verified" : "ai_assessed",
          proficiency_score: Math.max(0, Math.min(100, Math.round(evaluation.score))),
          evidence_summary: `${passed ? "Passed" : "Attempted"} SkillProof "${existing.challenge_title}" (${evaluation.score}/100): ${evaluation.summary_feedback.slice(0, 180)}`,
          verified_at: passed ? new Date().toISOString() : null,
          is_public: true,
        },
        { onConflict: "user_id,skill_name,tier" }
      );

      await supabase.from("notifications").insert({
        user_id: user.id,
        type: "skillproof_result",
        title: `SkillProof ${skillInfo.label}: ${evaluation.score}/100 (${passed ? "Verified" : "Needs Review"})`,
        body: evaluation.summary_feedback.slice(0, 140),
        link_url: "/skillproof",
      });

      return NextResponse.json({ assessment: updated });
    } catch (err) {
      if (err instanceof AiNotConfiguredError) {
        return NextResponse.json({ error: err.message, code: "AI_NOT_CONFIGURED" }, { status: 503 });
      }
      if (err instanceof AiRateLimitError) {
        return NextResponse.json({ error: err.message, code: "RATE_LIMITED" }, { status: 429 });
      }
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Skill assessment failed" },
        { status: 502 }
      );
    }
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
