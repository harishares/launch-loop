export type BusinessStructure =
  | "sole_proprietorship"
  | "partnership"
  | "llp"
  | "opc"
  | "private_limited"
  | "public_limited"
  | "section_8";

export type FormationStatus =
  | "draft"
  | "in_progress"
  | "portal_submitted"
  | "registered"
  | "post_reg_compliance";

export type ComplianceStatus =
  | "pre_launch"
  | "draft"
  | "submitted"
  | "document_review"
  | "professional_review"
  | "regulatory_clearance"
  | "approved"
  | "capital_ready";

export type InvestorTier = "high_tier" | "mid_tier_community";
export type InvestmentModel = "equity" | "profit_sharing";

export interface BusinessFormation {
  id: string;
  owner_id: string;
  project_id: string | null;
  workspace_id: string | null;
  business_name: string;
  business_activity: string;
  location_state: string | null;
  location_country: string;
  founders_count: number;
  initial_capital_inr: number;
  recommended_structure: BusinessStructure | null;
  selected_structure: BusinessStructure | null;
  registration_status: FormationStatus;
  applicable_registrations: {
    code: string;
    name: string;
    authority: string;
    portal_url: string;
    required: boolean;
    status: "pending" | "in_progress" | "completed";
    notes: string;
  }[];
  missing_information: string[];
  post_reg_compliance: { task: string; frequency: string; done: boolean }[];
  created_at: string;
  updated_at: string;
}

export interface CapitalListing {
  id: string;
  owner_id: string;
  project_id: string | null;
  formation_id: string | null;
  business_name: string;
  summary: string;
  industry: string;
  investor_category: "high_tier" | "community" | "both";
  investment_model: "equity" | "profit_sharing" | "both";
  target_amount_inr: number;
  min_contribution_inr: number;
  equity_offered_pct: number | null;
  profit_share_pct: number | null;
  profit_share_definition: string | null;
  compliance_status: ComplianceStatus;
  is_capital_active: boolean;
  transactions_enabled: boolean;
  regulatory_requirements: {
    authority: string;
    requirement: string;
    applicable: boolean;
    rationale: string;
  }[];
  compliance_checklist: Record<string, boolean>;
  reviewer_notes: string | null;
  created_at: string;
  updated_at: string;
}
