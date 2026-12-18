import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/launchloop";

export async function getAuthenticatedContext() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { supabase: null, user: null, profile: null as Profile | null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, profile: null as Profile | null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return {
    supabase,
    user,
    profile: (profile as Profile | null) ?? null,
  };
}

export function computeProfileCompletion(p: Partial<Profile>): number {
  const checks = [
    Boolean(p.full_name?.trim()),
    Boolean(p.headline?.trim()),
    Boolean(p.bio?.trim()),
    Boolean(p.primary_role),
    Boolean(p.location?.trim()),
    Boolean(p.career_objectives?.trim()),
    Boolean(p.interests && p.interests.length > 0),
    Boolean(p.github_url || p.linkedin_url || p.portfolio_url),
  ];
  const score = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  return Math.max(15, score);
}
