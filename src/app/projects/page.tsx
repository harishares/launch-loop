import { AuthenticatedShell } from "@/components/AuthenticatedShell";
import { ProjectsListClient } from "@/components/ProjectsListClient";
import { getAuthenticatedContext } from "@/lib/auth";
import type { Project } from "@/types/launchloop";

export default async function ProjectsPage() {
  const { supabase, user } = await getAuthenticatedContext();
  let projects: Project[] = [];

  if (supabase && user) {
    const { data } = await supabase
      .from("projects")
      .select("*")
      .order("updated_at", { ascending: false });
    projects = (data as Project[]) || [];
  }

  return (
    <AuthenticatedShell>
      <ProjectsListClient initialProjects={projects} />
    </AuthenticatedShell>
  );
}
