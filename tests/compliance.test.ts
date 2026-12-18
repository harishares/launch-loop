import { describe, expect, it } from "vitest";
import {
  canActivateCapital,
  COMPLIANCE_CHECKLIST_KEYS,
  determineRegulatoryRequirements,
  isValidComplianceTransition,
} from "@/lib/compliance";

describe("Mandatory Capital Compliance Engine", () => {
  it("blocks capital_ready activation unless all compliance checklist items are verified", () => {
    const incompleteChecklist: Record<string, boolean> = {
      business_registration: true,
      pan_tax: true,
    };

    const blocked = canActivateCapital("capital_ready", incompleteChecklist);
    expect(blocked.allowed).toBe(false);
    expect(blocked.missingKeys.length).toBeGreaterThan(0);

    const completeChecklist: Record<string, boolean> = {};
    for (const item of COMPLIANCE_CHECKLIST_KEYS) {
      completeChecklist[item.key] = true;
    }
    const allowed = canActivateCapital("capital_ready", completeChecklist);
    expect(allowed.allowed).toBe(true);
    expect(allowed.missingKeys).toEqual([]);
  });

  it("enforces sequential compliance transitions and prevents skipping stages", () => {
    expect(isValidComplianceTransition("pre_launch", "draft")).toBe(true);
    expect(isValidComplianceTransition("submitted", "document_review")).toBe(true);
    expect(isValidComplianceTransition("pre_launch", "capital_ready")).toBe(false);
    expect(isValidComplianceTransition("submitted", "approved")).toBe(false);
  });

  it("determines SEBI/RBI applicability contextually rather than assuming every business needs them", () => {
    const localProfitShare = determineRegulatoryRequirements({
      structure: "llp",
      investmentModel: "profit_sharing",
      investorCategory: "community",
      targetAmountInr: 500000,
      hasForeignInvestment: false,
    });
    const sebi = localProfitShare.find((r) => r.authority === "SEBI");
    const rbi = localProfitShare.find((r) => r.authority === "RBI");
    expect(sebi?.applicable).toBe(false);
    expect(rbi?.applicable).toBe(false);

    const foreignPublicEquity = determineRegulatoryRequirements({
      structure: "public_limited",
      investmentModel: "equity",
      investorCategory: "both",
      targetAmountInr: 20000000,
      hasForeignInvestment: true,
    });
    expect(foreignPublicEquity.find((r) => r.authority === "SEBI")?.applicable).toBe(true);
    expect(foreignPublicEquity.find((r) => r.authority === "RBI")?.applicable).toBe(true);
  });
});
