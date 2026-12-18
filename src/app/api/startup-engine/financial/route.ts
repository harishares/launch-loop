import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";
import { buildFinancialScenarios } from "@/lib/financial";

const financialSchema = z.object({
  workspace_id: z.string().uuid(),
  revenue_model: z.enum([
    "subscription",
    "freemium",
    "commission",
    "marketplace",
    "one_time",
    "service",
    "licensing",
    "advertising",
  ]),
  startup_costs: z.number().min(0),
  monthly_fixed_expenses: z.number().min(0),
  variable_cost_per_unit: z.number().min(0),
  selling_price_per_unit: z.number().min(0),
  estimated_monthly_units: z.number().min(0),
  monthly_marketing_spend: z.number().min(0),
  new_customers_per_month: z.number().min(0),
  avg_customer_lifespan_months: z.number().min(1),
});

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = financialSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid financial inputs" }, { status: 400 });
  }

  const { workspace_id, ...assumptions } = parsed.data;
  const { expected, scenarios } = buildFinancialScenarios(assumptions);

  const { data, error } = await supabase
    .from("financial_models")
    .insert({
      workspace_id,
      user_id: user.id,
      revenue_model: assumptions.revenue_model,
      assumptions,
      calculated_metrics: expected,
      scenarios,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ financialModel: data }, { status: 201 });
}
