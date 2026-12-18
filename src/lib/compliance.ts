import type { BusinessStructure, ComplianceStatus } from "@/types/capital";

export const COMPLIANCE_STATUS_ORDER: ComplianceStatus[] = [
  "pre_launch",
  "draft",
  "submitted",
  "document_review",
  "professional_review",
  "regulatory_clearance",
  "approved",
  "capital_ready",
];

export const COMPLIANCE_CHECKLIST_KEYS = [
  { key: "business_registration", label: "Legal business registration / incorporation verified" },
  { key: "founder_ownership", label: "Founder identity & ownership cap table verified" },
  { key: "pan_tax", label: "PAN & applicable tax registrations (TAN / GST) verified" },
  { key: "financial_docs", label: "Financial statements / projections & bank details verified" },
  { key: "company_records", label: "Company records (MoA/AoA or Partnership/LLP Deed) verified" },
  { key: "investment_agreements", label: "Draft equity or profit-sharing agreement reviewed" },
  { key: "mca_sebi_rbi", label: "Applicable MCA / SEBI / RBI regulatory checks cleared" },
  { key: "professional_verification", label: "CA / CS / Legal professional verification signed off" },
] as const;

export function determineRegulatoryRequirements(params: {
  structure: BusinessStructure | null;
  investmentModel: "equity" | "profit_sharing" | "both";
  investorCategory: "high_tier" | "community" | "both";
  targetAmountInr: number;
  hasForeignInvestment?: boolean;
}) {
  const { structure, investmentModel, investorCategory, targetAmountInr, hasForeignInvestment } = params;
  const isCompany =
    structure === "private_limited" ||
    structure === "public_limited" ||
    structure === "opc" ||
    structure === "section_8";

  const offersEquity = investmentModel === "equity" || investmentModel === "both";
  const isPublicOrLargeCommunity =
    structure === "public_limited" ||
    (offersEquity && investorCategory !== "high_tier" && targetAmountInr > 10000000);

  return [
    {
      authority: "Income Tax Dept",
      requirement: "Business PAN & TAN",
      applicable: true,
      rationale: "Mandatory tax identity for all registered Indian businesses and TDS compliance.",
    },
    {
      authority: "MCA (Ministry of Corporate Affairs)",
      requirement: isCompany
        ? "MCA Incorporation, PAS-3 / Private Placement & Share Allotment filings"
        : structure === "llp"
          ? "MCA LLP Agreement & Form 3/8/11 filings"
          : "State / Registrar of Firms or local business registration",
      applicable: isCompany || structure === "llp",
      rationale:
        isCompany || structure === "llp"
          ? "Companies and LLPs are governed by MCA statutory filings."
          : "Sole proprietorships and general partnerships do not file with MCA.",
    },
    {
      authority: "SEBI",
      requirement: "Securities offering / public issue / AIF / crowdfunding compliance",
      applicable: isPublicOrLargeCommunity,
      rationale: isPublicOrLargeCommunity
        ? "Public equity offers or broad retail equity pooling may trigger SEBI ICDR / crowdfunding regulations."
        : "Private placement within statutory limits or bilateral profit-sharing agreements generally do not require SEBI registration, subject to legal review.",
    },
    {
      authority: "RBI",
      requirement: "FEMA / NBFC / Payment Aggregator compliance",
      applicable: Boolean(hasForeignInvestment),
      rationale: hasForeignInvestment
        ? "Cross-border capital inflows require RBI FEMA (FC-GPR / ODI) reporting."
        : "Domestic non-lending equity or profit-sharing does not trigger RBI NBFC or FEMA filings unless foreign investors participate.",
    },
  ];
}

export function canActivateCapital(
  nextStatus: ComplianceStatus,
  checklist: Record<string, boolean>
): { allowed: boolean; missingKeys: string[] } {
  if (nextStatus !== "capital_ready") {
    return { allowed: true, missingKeys: [] };
  }
  const missingKeys = COMPLIANCE_CHECKLIST_KEYS.filter((item) => !checklist[item.key]).map(
    (item) => item.label
  );
  return {
    allowed: missingKeys.length === 0,
    missingKeys,
  };
}

export function isValidComplianceTransition(
  current: ComplianceStatus,
  next: ComplianceStatus
): boolean {
  const idxCurrent = COMPLIANCE_STATUS_ORDER.indexOf(current);
  const idxNext = COMPLIANCE_STATUS_ORDER.indexOf(next);
  if (idxCurrent === -1 || idxNext === -1) return false;
  // Allow moving forward step-by-step or stepping back to pre_launch/document_review
  return idxNext <= idxCurrent + 1;
}
