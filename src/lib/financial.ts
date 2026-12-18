export type RevenueModelType =
  | "subscription"
  | "freemium"
  | "commission"
  | "marketplace"
  | "one_time"
  | "service"
  | "licensing"
  | "advertising";

export interface FinancialAssumptionsInput {
  revenue_model: RevenueModelType;
  startup_costs: number;
  monthly_fixed_expenses: number;
  variable_cost_per_unit: number;
  selling_price_per_unit: number;
  estimated_monthly_units: number;
  monthly_marketing_spend: number;
  new_customers_per_month: number;
  avg_customer_lifespan_months: number;
}

export interface CalculatedFinancialMetrics {
  monthly_revenue: number;
  monthly_variable_costs: number;
  monthly_total_expenses: number;
  gross_profit: number;
  gross_margin_pct: number;
  net_profit_monthly: number;
  net_margin_pct: number;
  contribution_margin_per_unit: number;
  break_even_units_monthly: number | null;
  break_even_months_payback: number | null;
  cac: number | null;
  ltv: number;
  ltv_cac_ratio: number | null;
  month_6_cumulative_cashflow: number;
  month_12_cumulative_cashflow: number;
}

export interface FinancialScenarios {
  conservative: CalculatedFinancialMetrics;
  expected: CalculatedFinancialMetrics;
  optimistic: CalculatedFinancialMetrics;
}

export function calculateMetrics(
  input: FinancialAssumptionsInput,
  volumeMultiplier = 1,
  priceMultiplier = 1
): CalculatedFinancialMetrics {
  const effectivePrice = Math.max(0, input.selling_price_per_unit * priceMultiplier);
  const units = Math.max(0, Math.round(input.estimated_monthly_units * volumeMultiplier));
  const customers = Math.max(0, Math.round(input.new_customers_per_month * volumeMultiplier));

  const monthly_revenue = round2(effectivePrice * units);
  const monthly_variable_costs = round2(input.variable_cost_per_unit * units);
  const monthly_total_expenses = round2(
    input.monthly_fixed_expenses + monthly_variable_costs + input.monthly_marketing_spend
  );

  const gross_profit = round2(monthly_revenue - monthly_variable_costs);
  const gross_margin_pct =
    monthly_revenue > 0 ? round2((gross_profit / monthly_revenue) * 100) : 0;

  const net_profit_monthly = round2(monthly_revenue - monthly_total_expenses);
  const net_margin_pct =
    monthly_revenue > 0 ? round2((net_profit_monthly / monthly_revenue) * 100) : 0;

  const contribution_margin_per_unit = round2(effectivePrice - input.variable_cost_per_unit);
  const break_even_units_monthly =
    contribution_margin_per_unit > 0
      ? Math.ceil(
          (input.monthly_fixed_expenses + input.monthly_marketing_spend) /
            contribution_margin_per_unit
        )
      : null;

  const break_even_months_payback =
    net_profit_monthly > 0 ? round2(input.startup_costs / net_profit_monthly) : null;

  const cac = customers > 0 ? round2(input.monthly_marketing_spend / customers) : null;
  const avgMonthlyRevPerCustomer =
    customers > 0 ? monthly_revenue / Math.max(customers, 1) : effectivePrice;
  const ltv = round2(
    avgMonthlyRevPerCustomer *
      Math.max(1, input.avg_customer_lifespan_months) *
      (gross_margin_pct > 0 ? gross_margin_pct / 100 : 1)
  );
  const ltv_cac_ratio = cac && cac > 0 ? round2(ltv / cac) : null;

  const month_6_cumulative_cashflow = round2(-input.startup_costs + net_profit_monthly * 6);
  const month_12_cumulative_cashflow = round2(-input.startup_costs + net_profit_monthly * 12);

  return {
    monthly_revenue,
    monthly_variable_costs,
    monthly_total_expenses,
    gross_profit,
    gross_margin_pct,
    net_profit_monthly,
    net_margin_pct,
    contribution_margin_per_unit,
    break_even_units_monthly,
    break_even_months_payback,
    cac,
    ltv,
    ltv_cac_ratio,
    month_6_cumulative_cashflow,
    month_12_cumulative_cashflow,
  };
}

export function buildFinancialScenarios(input: FinancialAssumptionsInput): {
  expected: CalculatedFinancialMetrics;
  scenarios: FinancialScenarios;
} {
  const expected = calculateMetrics(input, 1.0, 1.0);
  return {
    expected,
    scenarios: {
      conservative: calculateMetrics(input, 0.65, 0.9),
      expected,
      optimistic: calculateMetrics(input, 1.45, 1.05),
    },
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
