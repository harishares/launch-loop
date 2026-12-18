import { describe, expect, it } from "vitest";
import { computeExplainableMatch } from "@/lib/matchmaking";
import type { IndividualDnaSkill, Profile, Project } from "@/types/launchloop";

const baseCandidate: Profile = {
  id: "u1",
  email: "dev@example.com",
  full_name: "Aarav",
  avatar_url: null,
  headline: "Full-stack React & Python dev",
  bio: null,
  primary_role: "developer",
  verified_roles: ["developer"],
  location: "Bengaluru",
  remote_preference: "remote",
  availability_hours_per_week: 20,
  career_objectives: "Build an AI SaaS product",
  interests: ["Edtech", "AI"],
  github_url: null,
  linkedin_url: null,
  portfolio_url: null,
  institution: null,
  visibility: "ecosystem",
  profile_completion: 85,
  onboarding_completed: true,
  created_at: "",
  updated_at: "",
};

const baseProject: Project = {
  id: "p1",
  owner_id: "owner1",
  title: "EduLoop AI",
  tagline: "AI tutor",
  problem_statement: "Students lack personalized feedback",
  proposed_solution: "Adaptive AI practice platform",
  industry: "Edtech",
  stage: "mvp",
  business_model: "Subscription",
  target_audience: "College students",
  tech_stack: ["Next.js", "Python"],
  required_skills: ["React", "Python", "UI/UX", "Digital Marketing"],
  objectives: [],
  challenges: [],
  location: "Remote",
  remote_friendly: true,
  visibility: "ecosystem",
  trust_score: 50,
  readiness_score: 40,
  funding_goal: null,
  created_at: "",
  updated_at: "",
};

describe("computeExplainableMatch", () => {
  it("distinguishes verified skills from self-declared skills and identifies missing requirements", () => {
    const skills: IndividualDnaSkill[] = [
      {
        id: "s1",
        user_id: "u1",
        skill_name: "React",
        category: "technical",
        tier: "practically_verified",
        proficiency_score: 90,
        evidence_summary: "Passed SkillProof React",
        evidence_url: null,
        challenged_by_user: false,
        challenge_note: null,
        is_public: true,
        verified_at: "2026-01-01",
        created_at: "",
        updated_at: "",
      },
      {
        id: "s2",
        user_id: "u1",
        skill_name: "Python",
        category: "technical",
        tier: "self_declared",
        proficiency_score: 70,
        evidence_summary: "Self-declared",
        evidence_url: null,
        challenged_by_user: false,
        challenge_note: null,
        is_public: true,
        verified_at: null,
        created_at: "",
        updated_at: "",
      },
    ];

    const result = computeExplainableMatch({
      candidate: baseCandidate,
      candidateSkills: skills,
      project: baseProject,
      existingTeamRoles: ["founder", "designer"],
    });

    expect(result.matchedVerifiedSkills).toEqual(["React (practically verified)"]);
    expect(result.matchedSelfDeclaredSkills).toEqual(["Python (self-declared)"]);
    expect(result.missingSkills).toEqual(["UI/UX", "Digital Marketing"]);
    expect(result.compatibilityScore).toBeGreaterThan(40);
    expect(result.compatibilityScore).toBeLessThanOrEqual(100);
    expect(result.teamComplementarity).toContain("Complementary role (developer)");
  });

  it("scores higher when skills are verified rather than only self-declared", () => {
    const selfSkill: IndividualDnaSkill[] = [
      {
        id: "s1",
        user_id: "u1",
        skill_name: "React",
        category: "technical",
        tier: "self_declared",
        proficiency_score: 80,
        evidence_summary: "Self",
        evidence_url: null,
        challenged_by_user: false,
        challenge_note: null,
        is_public: true,
        verified_at: null,
        created_at: "",
        updated_at: "",
      },
    ];
    const verifiedSkill: IndividualDnaSkill[] = [
      { ...selfSkill[0], tier: "practically_verified", verified_at: "2026-01-01" },
    ];

    const a = computeExplainableMatch({
      candidate: baseCandidate,
      candidateSkills: selfSkill,
      project: baseProject,
    });
    const b = computeExplainableMatch({
      candidate: baseCandidate,
      candidateSkills: verifiedSkill,
      project: baseProject,
    });

    expect(b.compatibilityScore).toBeGreaterThan(a.compatibilityScore);
  });
});
