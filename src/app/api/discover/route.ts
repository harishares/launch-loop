import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth";
import { computeExplainableMatch } from "@/lib/matchmaking";
import type { IndividualDnaSkill, Profile, Project } from "@/types/launchloop";

export async function GET(request: Request) {
  const { supabase, user, profile } = await getAuthenticatedContext();
  if (!supabase) return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const industry = searchParams.get("industry") || "";
  const stage = searchParams.get("stage") || "";
  const remoteOnly = searchParams.get("remote") === "true";
  const skillFilter = (searchParams.get("skill") || "").trim().toLowerCase();
  const roleFilter = searchParams.get("role") || "";

  // Fetch visible projects & open positions
  let projQuery = supabase
    .from("projects")
    .select("*, project_positions(*)")
    .in("visibility", user ? ["public", "ecosystem"] : ["public"])
    .order("updated_at", { ascending: false })
    .limit(50);

  if (industry) projQuery = projQuery.ilike("industry", `%${industry}%`);
  if (stage) projQuery = projQuery.eq("stage", stage);
  if (remoteOnly) projQuery = projQuery.eq("remote_friendly", true);

  // Fetch visible ecosystem people if signed in
  const peoplePromise = user
    ? supabase
        .from("profiles")
        .select("*, individual_dna_skills(*)")
        .neq("id", user.id)
        .in("visibility", ["public", "ecosystem"])
        .limit(40)
    : Promise.resolve({ data: [] });

  const mySkillsPromise = user
    ? supabase.from("individual_dna_skills").select("*").eq("user_id", user.id)
    : Promise.resolve({ data: [] });

  const myBookmarksPromise = user
    ? supabase.from("project_bookmarks").select("project_id").eq("user_id", user.id)
    : Promise.resolve({ data: [] });

  const [projRes, peopleRes, mySkillsRes, bookmarksRes] = await Promise.all([
    projQuery,
    peoplePromise,
    mySkillsPromise,
    myBookmarksPromise,
  ]);

  const mySkills = (mySkillsRes.data as IndividualDnaSkill[]) || [];
  const bookmarkedIds = new Set(
    ((bookmarksRes.data as { project_id: string }[]) || []).map((b) => b.project_id)
  );

  let projects = (projRes.data || []) as (Project & { project_positions?: unknown[] })[];
  if (q) {
    projects = projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.problem_statement.toLowerCase().includes(q) ||
        p.industry.toLowerCase().includes(q) ||
        (p.required_skills || []).some((s) => s.toLowerCase().includes(q))
    );
  }
  if (skillFilter) {
    projects = projects.filter((p) =>
      (p.required_skills || []).some((s) => s.toLowerCase().includes(skillFilter))
    );
  }

  const enrichedProjects = projects.map((p) => {
    const match =
      profile && user
        ? computeExplainableMatch({
            candidate: profile,
            candidateSkills: mySkills,
            project: p,
          })
        : null;
    return {
      ...p,
      isBookmarked: bookmarkedIds.has(p.id),
      matchExplanation: match,
    };
  });

  let people = (peopleRes.data || []) as (Profile & {
    individual_dna_skills?: IndividualDnaSkill[];
  })[];
  if (roleFilter) {
    people = people.filter((p) => p.primary_role === roleFilter);
  }
  if (q) {
    people = people.filter(
      (p) =>
        (p.full_name || "").toLowerCase().includes(q) ||
        (p.headline || "").toLowerCase().includes(q) ||
        (p.individual_dna_skills || []).some((s) =>
          s.skill_name.toLowerCase().includes(q)
        )
    );
  }
  if (skillFilter) {
    people = people.filter((p) =>
      (p.individual_dna_skills || []).some((s) =>
        s.skill_name.toLowerCase().includes(skillFilter)
      )
    );
  }

  return NextResponse.json({
    projects: enrichedProjects,
    people,
  });
}
