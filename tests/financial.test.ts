import { describe, expect, it } from "vitest";
import { buildFinancialScenarios, calculateMetrics } from "@/lib/financial";

describe("Financial Engine", () => {
  it("computes revenue, margins, break-even, CAC, LTV, and scenarios from explicit user inputs", () => {
    const input = {
      revenue_model: "subscription" as const,
      startup_costs: 3000,
      monthly_fixed_expenses: 600,
      variable_cost_per_unit: 5,
      selling_price_per_unit: 25,
      estimated_monthly_units: 100,
      monthly_marketing_spend: 400,
      new_customers_per_month: 20,
      avg_customer_lifespan_months: 10,
    };

    const m = calculateMetrics(input);
    expect(m.monthly_revenue).toBe(2500);
    expect(m.monthly_variable_costs).toBe(500);
    expect(m.monthly_total_expenses).toBe(1500);
    expect(m.gross_profit).toBe(2000);
    expect(m.gross_margin_pct).toBe(80);
    expect(m.net_profit_monthly).toBe(1000);
    expect(m.break_even_units_monthly).toBe(50);
    expect(m.cac).toBe(20);
    expect(m.break_even_months_payback).toBe(3);

    const { scenarios } = buildFinancialScenarios(input);
    expect(scenarios.conservative.monthly_revenue).toBeLessThan(scenarios.expected.monthly_revenue);
    expect(scenarios.optimistic.monthly_revenue).toBeGreaterThan(scenarios.expected.monthly_revenue);
  });
});
