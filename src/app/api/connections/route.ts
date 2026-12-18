import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const createConnSchema = z.object({
  recipient_id: z.string().uuid(),
  message: z.string().max(400).optional(),
});

const patchConnSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["accepted", "rejected"]),
});

export async function GET() {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("connections")
    .select(
      "*, requester:profiles!connections_requester_id_fkey(id, full_name, headline, primary_role), recipient:profiles!connections_recipient_id_fkey(id, full_name, headline, primary_role)"
    )
    .or(`requester_id.eq.${user.id},recipient_id.eq.${user.id}`)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ connections: data || [] });
}

export async function POST(request: Request) {
  const { supabase, user, profile } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user || !profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createConnSchema.safeParse(body);
  if (!parsed.success || parsed.data.recipient_id === user.id) {
    return NextResponse.json({ error: "Invalid connection request" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("connections")
    .insert({
      requester_id: user.id,
      recipient_id: parsed.data.recipient_id,
      message: parsed.data.message || null,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await supabase.from("notifications").insert({
    user_id: parsed.data.recipient_id,
    type: "connection_request",
    title: `Connection request from ${profile.full_name || profile.email}`,
    body: parsed.data.message || "Wants to connect on LaunchLoop.",
    link_url: "/notifications",
  });

  return NextResponse.json({ connection: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { supabase, user, profile } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user || !profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = patchConnSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });

  const { data, error } = await supabase
    .from("connections")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id)
    .eq("recipient_id", user.id)
    .select("*")
    .single();

  if (error || !data) return NextResponse.json({ error: "Connection not found" }, { status: 404 });

  if (parsed.data.status === "accepted") {
    await supabase.from("notifications").insert({
      user_id: data.requester_id,
      type: "connection_accepted",
      title: `${profile.full_name || profile.email} accepted your connection`,
      link_url: "/messages",
    });
  }

  return NextResponse.json({ connection: data });
}
