import type { IndividualDnaSkill, Profile, Project } from "@/types/launchloop";

export interface MatchExplanation {
  compatibilityScore: number;
  matchedVerifiedSkills: string[];
  matchedSelfDeclaredSkills: string[];
  missingSkills: string[];
  reasons: string[];
  missingInformationToImprove: string[];
  teamComplementarity: string;
}

function normalizeSkill(s: string): string {
  return s.trim().toLowerCase();
}

export function computeExplainableMatch(params: {
  candidate: Profile;
  candidateSkills: IndividualDnaSkill[];
  project: Project;
  existingTeamRoles?: string[];
}): MatchExplanation {
  const { candidate, candidateSkills, project, existingTeamRoles = [] } = params;

  const required = (project.required_skills || [])
    .map((s) => s.trim())
    .filter(Boolean);

  const skillByNorm = new Map<string, IndividualDnaSkill>();
  for (const sk of candidateSkills) {
    const key = normalizeSkill(sk.skill_name);
    const prev = skillByNorm.get(key);
    const rank = (t: IndividualDnaSkill["tier"]) =>
      t === "practically_verified" || t === "project_demonstrated"
        ? 3
        : t === "ai_assessed"
          ? 2
          : 1;
    if (!prev || rank(sk.tier) > rank(prev.tier)) {
      skillByNorm.set(key, sk);
    }
  }

  const matchedVerifiedSkills: string[] = [];
  const matchedSelfDeclaredSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const req of required) {
    const match = skillByNorm.get(normalizeSkill(req));
    if (!match) {
      missingSkills.push(req);
    } else if (
      match.tier === "practically_verified" ||
      match.tier === "project_demonstrated" ||
      match.tier === "ai_assessed"
    ) {
      matchedVerifiedSkills.push(`${req} (${match.tier.replace("_", " ")})`);
    } else {
      matchedSelfDeclaredSkills.push(`${req} (self-declared)`);
    }
  }

  // Skill compatibility score (up to 65 points)
  let skillScore = 0;
  if (required.length > 0) {
    const verifiedWeight = matchedVerifiedSkills.length * 1.0;
    const selfWeight = matchedSelfDeclaredSkills.length * 0.65;
    skillScore = Math.min(
      65,
      Math.round(((verifiedWeight + selfWeight) / required.length) * 65)
    );
  } else {
    skillScore = candidateSkills.length > 0 ? 35 : 15;
  }

  // Interest / industry alignment (up to 15 points)
  const interestsNorm = (candidate.interests || []).map(normalizeSkill);
  const industryNorm = normalizeSkill(project.industry || "");
  const industryMatch =
    industryNorm &&
    interestsNorm.some((i) => i.includes(industryNorm) || industryNorm.includes(i));
  const interestScore = industryMatch ? 15 : interestsNorm.length > 0 ? 6 : 0;

  // Availability & remote fit (up to 10 points)
  let logisticsScore = 0;
  if (candidate.availability_hours_per_week >= 10) logisticsScore += 5;
  else if (candidate.availability_hours_per_week >= 5) logisticsScore += 3;

  if (project.remote_friendly || candidate.remote_preference === "remote") {
    logisticsScore += 5;
  } else if (
    project.location &&
    candidate.location &&
    normalizeSkill(project.location) === normalizeSkill(candidate.location)
  ) {
    logisticsScore += 5;
  }

  // Complementary role bonus (up to 10 points)
  const roleNeededComplement = !existingTeamRoles.includes(candidate.primary_role);
  const complementarityScore = roleNeededComplement ? 10 : 4;

  const compatibilityScore = Math.max(
    5,
    Math.min(100, skillScore + interestScore + logisticsScore + complementarityScore)
  );

  const reasons: string[] = [];
  if (matchedVerifiedSkills.length > 0) {
    reasons.push(
      `Has evidence-backed skills matching project needs: ${matchedVerifiedSkills.join(", ")}.`
    );
  }
  if (matchedSelfDeclaredSkills.length > 0) {
    reasons.push(
      `Self-declared skills align with requirements (not yet practically verified): ${matchedSelfDeclaredSkills.join(", ")}.`
    );
  }
  if (industryMatch) {
    reasons.push(`Profile interests align with ${project.industry}.`);
  }
  if (roleNeededComplement) {
    reasons.push(
      `Adds complementary "${candidate.primary_role}" perspective not yet covered on the core team.`
    );
  }
  if (reasons.length === 0) {
    reasons.push(
      "Partial baseline fit based on ecosystem availability; direct skill overlap is currently limited."
    );
  }

  const missingInformationToImprove: string[] = [];
  if (matchedVerifiedSkills.length === 0 && candidateSkills.length > 0) {
    missingInformationToImprove.push(
      "Completing SkillProof or linking project evidence would verify claimed skills."
    );
  }
  if (candidate.availability_hours_per_week === 0) {
    missingInformationToImprove.push("Specify weekly hours available in profile.");
  }
  if (!candidate.career_objectives) {
    missingInformationToImprove.push("Add career objectives to refine role-stage alignment.");
  }
  if (required.length === 0) {
    missingInformationToImprove.push("Project should publish explicit required skills in Project DNA.");
  }

  const teamComplementarity = roleNeededComplement
    ? `Complementary role (${candidate.primary_role}) fills a gap alongside [${existingTeamRoles.join(", ") || "founder"}].`
    : `Overlaps with existing ${candidate.primary_role} capacity on the team.`;

  return {
    compatibilityScore,
    matchedVerifiedSkills,
    matchedSelfDeclaredSkills,
    missingSkills,
    reasons,
    missingInformationToImprove,
    teamComplementarity,
  };
}
