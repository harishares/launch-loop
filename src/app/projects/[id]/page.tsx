import { notFound } from "next/navigation";
import { AuthenticatedShell } from "@/components/AuthenticatedShell";
import { ProjectWorkspaceClient } from "@/components/ProjectWorkspaceClient";
import { getAuthenticatedContext } from "@/lib/auth";
import type { Project, ProjectPosition } from "@/types/launchloop";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, user } = await getAuthenticatedContext();

  if (!supabase || !user) {
    return (
      <AuthenticatedShell>
        <div className="ll-card p-6 text-sm text-[var(--text-secondary)]">
          Sign in with Supabase configured to inspect this project workspace.
        </div>
      </AuthenticatedShell>
    );
  }

  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single();

  if (!project) notFound();

  const [positions, members, milestones, tasks, contributions, applications] =
    await Promise.all([
      supabase.from("project_positions").select("*").eq("project_id", id).order("created_at"),
      supabase
        .from("project_members")
        .select("*, profiles(id, full_name, headline, primary_role)")
        .eq("project_id", id),
      supabase.from("project_milestones").select("*").eq("project_id", id).order("stage_number"),
      supabase
        .from("project_tasks")
        .select("*")
        .eq("project_id", id)
        .order("created_at", { ascending: false }),
      supabase
        .from("contributions")
        .select("*, profiles(full_name)")
        .eq("project_id", id)
        .order("created_at", { ascending: false }),
      project.owner_id === user.id
        ? supabase
            .from("project_applications")
            .select("*, profiles(id, full_name, headline, primary_role)")
            .eq("project_id", id)
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
    ]);

  return (
    <AuthenticatedShell>
      <ProjectWorkspaceClient
        initialProject={project as Project}
        initialPositions={(positions.data as ProjectPosition[]) || []}
        initialMembers={members.data || []}
        initialMilestones={milestones.data || []}
        initialTasks={tasks.data || []}
        initialApplications={applications.data || []}
        initialContributions={contributions.data || []}
        currentUserId={user.id}
      />
    </AuthenticatedShell>
  );
}
