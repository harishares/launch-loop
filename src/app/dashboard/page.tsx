import { AuthenticatedShell } from "@/components/AuthenticatedShell";
import { RoleDashboardClient, type DashboardBundle } from "@/components/RoleDashboards";
import { getAuthenticatedContext } from "@/lib/auth";
import type { IndividualDnaSkill, Project, StartupWorkspace } from "@/types/launchloop";

export default async function DashboardPage() {
  const { supabase, user, profile } = await getAuthenticatedContext();

  if (!supabase || !user || !profile) {
    return (
      <AuthenticatedShell>
        <div className="ll-card p-6 text-sm text-[var(--text-secondary)]">
          Sign in with Supabase configured to view your live role-aware LaunchLoop dashboard.
        </div>
      </AuthenticatedShell>
    );
  }

  const [
    skillsRes,
    metricsRes,
    myProjectsRes,
    myAppsRes,
    myTasksRes,
    workspacesRes,
    analysesCountRes,
    ecosystemProjectsRes,
    investorInterestsRes,
    publicReportsRes,
    skillproofRes,
  ] = await Promise.all([
    supabase.from("individual_dna_skills").select("*").eq("user_id", user.id).order("proficiency_score", { ascending: false }),
    supabase.from("individual_dna_metrics").select("reliability_score, collaboration_count, tasks_completed, contribution_points").eq("user_id", user.id).single(),
    supabase.from("projects").select("*").eq("owner_id", user.id).order("updated_at", { ascending: false }),
    supabase.from("project_applications").select("id, status, project_id, projects(title)").eq("applicant_id", user.id).order("created_at", { ascending: false }),
    supabase.from("project_tasks").select("id, title, priority, status, project_id").eq("assignee_id", user.id).order("created_at", { ascending: false }),
    supabase.from("startup_workspaces").select("*").eq("owner_id", user.id).order("updated_at", { ascending: false }),
    supabase.from("ai_analyses").select("*", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("projects").select("*").in("visibility", ["public", "ecosystem"]).order("updated_at", { ascending: false }).limit(15),
    supabase.from("investor_interests").select("id, project_id, pipeline_stage").eq("investor_id", user.id),
    supabase.from("startup_reports").select("id, title, created_at").eq("is_public_to_investors", true).order("created_at", { ascending: false }).limit(10),
    supabase.from("skillproof_assessments").select("*", { count: "exact", head: true }).eq("user_id", user.id).eq("passed", true),
  ]);

  const myProjectIds = ((myProjectsRes.data as Project[]) || []).map((p) => p.id);
  let openPositionsCount = 0;
  let pendingApplicationsCount = 0;

  if (myProjectIds.length > 0) {
    const [posCount, appCount] = await Promise.all([
      supabase.from("project_positions").select("*", { count: "exact", head: true }).in("project_id", myProjectIds).eq("status", "open"),
      supabase.from("project_applications").select("*", { count: "exact", head: true }).in("project_id", myProjectIds).eq("status", "pending"),
    ]);
    openPositionsCount = posCount.count ?? 0;
    pendingApplicationsCount = appCount.count ?? 0;
  }

  const bundle: DashboardBundle = {
    profile,
    skills: (skillsRes.data as IndividualDnaSkill[]) || [],
    metrics: metricsRes.data,
    myProjects: (myProjectsRes.data as Project[]) || [],
    openPositionsCount,
    pendingApplicationsCount,
    myApplications: (myAppsRes.data as unknown as DashboardBundle["myApplications"]) || [],
    myTasks: myTasksRes.data || [],
    workspaces: (workspacesRes.data as StartupWorkspace[]) || [],
    analysesCount: analysesCountRes.count ?? 0,
    ecosystemProjects: (ecosystemProjectsRes.data as Project[]) || [],
    investorInterests: investorInterestsRes.data || [],
    publicReports: publicReportsRes.data || [],
    skillproofPassedCount: skillproofRes.count ?? 0,
  };

  return (
    <AuthenticatedShell>
      <RoleDashboardClient data={bundle} />
    </AuthenticatedShell>
  );
}
