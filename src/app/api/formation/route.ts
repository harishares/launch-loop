import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const createFormationSchema = z.object({
  business_name: z.string().min(2).max(140),
  business_activity: z.string().min(5).max(1500),
  location_state: z.string().max(100).optional(),
  location_country: z.string().max(80).default("India"),
  founders_count: z.number().int().min(1).max(50).default(1),
  initial_capital_inr: z.number().min(0).default(100000),
  project_id: z.string().uuid().optional().nullable(),
  workspace_id: z.string().uuid().optional().nullable(),
  selected_structure: z
    .enum([
      "sole_proprietorship",
      "partnership",
      "llp",
      "opc",
      "private_limited",
      "public_limited",
      "section_8",
    ])
    .optional(),
});

const patchFormationSchema = z.object({
  id: z.string().uuid(),
  selected_structure: z
    .enum([
      "sole_proprietorship",
      "partnership",
      "llp",
      "opc",
      "private_limited",
      "public_limited",
      "section_8",
    ])
    .optional(),
  registration_status: z
    .enum(["draft", "in_progress", "portal_submitted", "registered", "post_reg_compliance"])
    .optional(),
  applicable_registrations: z.array(z.record(z.string(), z.unknown())).optional(),
  post_reg_compliance: z.array(z.record(z.string(), z.unknown())).optional(),
});

function defaultRegistrationsFor(founders: number, capital: number, structure: string) {
  const isCompany = ["private_limited", "public_limited", "opc", "section_8"].includes(structure);
  return [
    {
      code: "PAN",
      name: "Business / Entity PAN",
      authority: "Income Tax Dept (NSDL / UTIITSL)",
      portal_url: "https://www.incometax.gov.in",
      required: true,
      status: "pending",
      notes: "For companies/LLPs, PAN is allotted alongside SPICe+ / FiLLiP. User completes OTP & payment.",
    },
    {
      code: "TAN",
      name: "Tax Deduction Account Number (TAN)",
      authority: "Income Tax Dept",
      portal_url: "https://tin.tin.nsdl.com",
      required: isCompany || founders > 1,
      status: "pending",
      notes: "Required before deducting TDS on salaries or contractor payments.",
    },
    {
      code: "MCA",
      name: isCompany ? "MCA SPICe+ Incorporation" : structure === "llp" ? "MCA FiLLiP LLP Filing" : "Local / State Registration",
      authority: isCompany || structure === "llp" ? "Ministry of Corporate Affairs" : "State Authority",
      portal_url: "https://www.mca.gov.in",
      required: true,
      status: "pending",
      notes: "Requires DSC, DIN, MoA/AoA or LLP Deed, and founder e-signatures on the official MCA portal.",
    },
    {
      code: "GST",
      name: "GST Registration",
      authority: "GST Network",
      portal_url: "https://www.gst.gov.in",
      required: capital >= 2000000,
      status: "pending",
      notes: "Mandatory above statutory turnover threshold or for interstate / e-commerce supply.",
    },
  ];
}

export async function GET() {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: formations, error } = await supabase
    .from("business_formations")
    .select("*")
    .eq("owner_id", user.id)
    .order("updated_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const formationIds = (formations || []).map((f) => f.id);
  let documents: never[] = [];
  let messages: never[] = [];

  if (formationIds.length > 0) {
    const [docsRes, msgsRes] = await Promise.all([
      supabase.from("formation_documents").select("*").in("formation_id", formationIds).order("created_at"),
      supabase.from("formation_messages").select("*").in("formation_id", formationIds).order("created_at"),
    ]);
    documents = (docsRes.data as never[]) || [];
    messages = (msgsRes.data as never[]) || [];
  }

  return NextResponse.json({ formations: formations || [], documents, messages });
}

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createFormationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid business formation details" }, { status: 400 });
  }

  const d = parsed.data;
  const recommended =
    d.selected_structure ||
    (d.founders_count === 1
      ? d.initial_capital_inr >= 500000
        ? "opc"
        : "sole_proprietorship"
      : d.initial_capital_inr >= 500000
        ? "private_limited"
        : "llp");

  const registrations = defaultRegistrationsFor(
    d.founders_count,
    d.initial_capital_inr,
    recommended
  );

  const postReg = [
    { task: "Open dedicated business current bank account", frequency: "One-time", done: false },
    { task: "Issue share certificates / execute LLP agreement & stamp duty", frequency: "Within 60 days", done: false },
    { task: "Appoint first statutory auditor (ADT-1 for Companies)", frequency: "Within 30 days", done: false },
    { task: "File INC-20A Commencement of Business", frequency: "Within 180 days", done: false },
  ];

  const { data: formation, error } = await supabase
    .from("business_formations")
    .insert({
      owner_id: user.id,
      project_id: d.project_id ?? null,
      workspace_id: d.workspace_id ?? null,
      business_name: d.business_name.trim(),
      business_activity: d.business_activity.trim(),
      location_state: d.location_state || null,
      location_country: d.location_country,
      founders_count: d.founders_count,
      initial_capital_inr: d.initial_capital_inr,
      recommended_structure: recommended,
      selected_structure: d.selected_structure || recommended,
      applicable_registrations: registrations,
      missing_information: ["Founder PAN/Aadhaar verification", "Registered office address proof"],
      post_reg_compliance: postReg,
    })
    .select("*")
    .single();

  if (error || !formation) {
    return NextResponse.json({ error: error?.message || "Failed to create formation" }, { status: 400 });
  }

  // Seed personalized document checklist
  const seedDocs = [
    { formation_id: formation.id, owner_id: user.id, doc_type: "pan", title: "Founder & Entity PAN", status: "missing" },
    { formation_id: formation.id, owner_id: user.id, doc_type: "aadhaar", title: "Founder Identity & Address Proof", status: "missing" },
    { formation_id: formation.id, owner_id: user.id, doc_type: "moa_aoa", title: "MoA / AoA or Partnership/LLP Deed", status: "missing" },
    { formation_id: formation.id, owner_id: user.id, doc_type: "coi", title: "Certificate of Incorporation / Registration", status: "missing" },
    { formation_id: formation.id, owner_id: user.id, doc_type: "financials", title: "Initial Capital & Bank Statement", status: "missing" },
  ];
  await supabase.from("formation_documents").insert(seedDocs);

  return NextResponse.json({ formation }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = patchFormationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

  const { id, ...updates } = parsed.data;
  const { data, error } = await supabase
    .from("business_formations")
    .update(updates)
    .eq("id", id)
    .eq("owner_id", user.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ formation: data });
}
