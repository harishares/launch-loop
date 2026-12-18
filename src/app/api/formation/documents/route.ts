import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const docPatchSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["missing", "drafted", "uploaded"]),
  file_name: z.string().max(200).optional(),
  storage_path: z.string().max(400).optional(),
});

const docCreateSchema = z.object({
  formation_id: z.string().uuid(),
  doc_type: z.enum([
    "pan",
    "tan",
    "gst",
    "aadhaar",
    "moa_aoa",
    "coi",
    "financials",
    "investment_agreement",
    "board_resolution",
    "other",
  ]),
  title: z.string().min(2).max(160),
  status: z.enum(["missing", "drafted", "uploaded"]).default("drafted"),
});

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData().catch(() => null);
    const docId = formData?.get("doc_id");
    const file = formData?.get("file");
    if (typeof docId !== "string" || !(file instanceof File)) {
      return NextResponse.json({ error: "Missing doc_id or file" }, { status: 400 });
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "Max 10 MB file size" }, { status: 400 });
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `formation/${user.id}/${Date.now()}-${safeName}`;
    const { error: upErr } = await supabase.storage
      .from("launchloop-files")
      .upload(storagePath, file, { contentType: file.type });

    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 400 });

    const { data: updated, error } = await supabase
      .from("formation_documents")
      .update({ status: "uploaded", file_name: file.name, storage_path: storagePath })
      .eq("id", docId)
      .eq("owner_id", user.id)
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ document: updated });
  }

  const body = await request.json().catch(() => null);
  const parsed = docCreateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid document payload" }, { status: 400 });

  const { data, error } = await supabase
    .from("formation_documents")
    .insert({ owner_id: user.id, ...parsed.data })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ document: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = docPatchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid update" }, { status: 400 });

  const { id, ...updates } = parsed.data;
  const { data, error } = await supabase
    .from("formation_documents")
    .update(updates)
    .eq("id", id)
    .eq("owner_id", user.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ document: data });
}
