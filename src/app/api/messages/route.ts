import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const createConvoSchema = z.object({
  kind: z.enum(["direct", "project_group"]).default("direct"),
  recipient_id: z.string().uuid().optional(),
  project_id: z.string().uuid().optional(),
  title: z.string().max(120).optional(),
});

const sendMsgSchema = z.object({
  conversation_id: z.string().uuid(),
  body: z.string().min(1).max(3000),
});

export async function GET(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const convoId = searchParams.get("conversation_id");

  if (convoId) {
    const { data: messages, error } = await supabase
      .from("messages")
      .select("*, sender:profiles(id, full_name, primary_role)")
      .eq("conversation_id", convoId)
      .order("created_at", { ascending: true });
    if (error) return NextResponse.json({ error: error.message }, { status: 403 });
    return NextResponse.json({ messages: messages || [] });
  }

  const { data: memberships } = await supabase
    .from("conversation_participants")
    .select(
      "conversation:conversations(*, conversation_participants(user_id, profiles(id, full_name, primary_role)))"
    )
    .eq("user_id", user.id);

  const conversations = (memberships || [])
    .map((m) => m.conversation)
    .filter(Boolean);

  return NextResponse.json({ conversations });
}

export async function POST(request: Request) {
  const { supabase, user, profile } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user || !profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const json = await request.json().catch(() => null);

  if (json && "conversation_id" in json) {
    const parsed = sendMsgSchema.safeParse(json);
    if (!parsed.success) return NextResponse.json({ error: "Empty message" }, { status: 400 });

    const { data: msg, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: parsed.data.conversation_id,
        sender_id: user.id,
        body: parsed.data.body.trim(),
      })
      .select("*, sender:profiles(id, full_name, primary_role)")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 403 });

    const { data: others } = await supabase
      .from("conversation_participants")
      .select("user_id")
      .eq("conversation_id", parsed.data.conversation_id)
      .neq("user_id", user.id);

    if (others && others.length > 0) {
      await supabase.from("notifications").insert(
        others.map((o) => ({
          user_id: o.user_id,
          type: "new_message",
          title: `New message from ${profile.full_name || profile.email}`,
          body: parsed.data.body.trim().slice(0, 120),
          link_url: `/messages?c=${parsed.data.conversation_id}`,
        }))
      );
    }

    return NextResponse.json({ message: msg }, { status: 201 });
  }

  const parsed = createConvoSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid conversation payload" }, { status: 400 });

  const { data: convo, error } = await supabase
    .from("conversations")
    .insert({
      kind: parsed.data.kind,
      project_id: parsed.data.project_id ?? null,
      title: parsed.data.title || null,
      created_by: user.id,
    })
    .select("*")
    .single();

  if (error || !convo) {
    return NextResponse.json({ error: error?.message || "Failed to create conversation" }, { status: 400 });
  }

  const participantIds = new Set<string>([user.id]);
  if (parsed.data.recipient_id) participantIds.add(parsed.data.recipient_id);

  if (parsed.data.kind === "project_group" && parsed.data.project_id) {
    const { data: members } = await supabase
      .from("project_members")
      .select("user_id")
      .eq("project_id", parsed.data.project_id);
    for (const m of members || []) participantIds.add(m.user_id);
  }

  await supabase.from("conversation_participants").insert(
    Array.from(participantIds).map((uid) => ({
      conversation_id: convo.id,
      user_id: uid,
    }))
  );

  return NextResponse.json({ conversation: convo }, { status: 201 });
}
