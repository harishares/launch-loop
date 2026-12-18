export type UserRole =
  | "student"
  | "founder"
  | "developer"
  | "designer"
  | "marketer"
  | "mentor"
  | "investor"
  | "admin";

export type SkillVerificationTier =
  | "self_declared"
  | "ai_assessed"
  | "practically_verified"
  | "project_demonstrated";

export type SkillCategory =
  | "technical"
  | "creative"
  | "business"
  | "communication";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  headline: string | null;
  bio: string | null;
  primary_role: UserRole;
  verified_roles: UserRole[];
  location: string | null;
  remote_preference: "remote" | "hybrid" | "onsite";
  availability_hours_per_week: number;
  career_objectives: string | null;
  interests: string[];
  github_url: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  institution: string | null;
  visibility: "public" | "ecosystem" | "private";
  profile_completion: number;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface IndividualDnaSkill {
  id: string;
  user_id: string;
  skill_name: string;
  category: SkillCategory;
  tier: SkillVerificationTier;
  proficiency_score: number; // 0..100
  evidence_summary: string;
  evidence_url: string | null;
  challenged_by_user: boolean;
  challenge_note: string | null;
  is_public: boolean;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  owner_id: string;
  title: string;
  tagline: string | null;
  problem_statement: string;
  proposed_solution: string;
  industry: string;
  stage:
    | "idea"
    | "validation"
    | "mvp"
    | "prototype"
    | "launched"
    | "growth"
    | "pre-seed"
    | "seed";
  business_model: string | null;
  target_audience: string | null;
  tech_stack: string[];
  required_skills: string[];
  objectives: string[];
  challenges: string[];
  location: string | null;
  remote_friendly: boolean;
  visibility: "public" | "ecosystem" | "private";
  trust_score: number;
  readiness_score: number;
  funding_goal: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectPosition {
  id: string;
  project_id: string;
  title: string;
  role_type: UserRole;
  required_skills: string[];
  description: string;
  commitment_type: "equity" | "paid" | "internship" | "collaboration" | "volunteer";
  hours_per_week: number;
  is_remote: boolean;
  status: "open" | "filled" | "closed";
  created_at: string;
}

export type StartupAiMode = "angel" | "judge" | "guide" | "triangle";

export interface StartupWorkspace {
  id: string;
  owner_id: string;
  project_id: string | null;
  name: string;
  product_type:
    | "saas"
    | "mobile_app"
    | "website"
    | "digital_product"
    | "physical_product"
    | "service"
    | "business_model"
    | "early_startup";
  idea_summary: string;
  problem: string;
  solution: string;
  target_customer: string;
  business_model: string;
  stage: string;
  visibility: "private" | "mentors" | "investors" | "public";
  created_at: string;
  updated_at: string;
}
