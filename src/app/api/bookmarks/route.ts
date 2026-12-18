import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext } from "@/lib/auth";

const bookmarkSchema = z.object({ project_id: z.string().uuid() });

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = bookmarkSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid project_id" }, { status: 400 });

  const { data: existing } = await supabase
    .from("project_bookmarks")
    .select("*")
    .eq("user_id", user.id)
    .eq("project_id", parsed.data.project_id)
    .maybeSingle();

  if (existing) {
    await supabase
      .from("project_bookmarks")
      .delete()
      .eq("user_id", user.id)
      .eq("project_id", parsed.data.project_id);
    return NextResponse.json({ bookmarked: false });
  }

  await supabase
    .from("project_bookmarks")
    .insert({ user_id: user.id, project_id: parsed.data.project_id });
  return NextResponse.json({ bookmarked: true });
}
