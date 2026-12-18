import { AuthenticatedShell } from "@/components/AuthenticatedShell";
import { StartupEngineClient } from "@/components/StartupEngineClient";
import { getAuthenticatedContext } from "@/lib/auth";
import type { StartupWorkspace } from "@/types/launchloop";

export default async function StartupEnginePage({
  searchParams,
}: {
  searchParams: Promise<{ w?: string }>;
}) {
  const sp = await searchParams;
  const { supabase, user } = await getAuthenticatedContext();

  let workspaces: StartupWorkspace[] = [];
  if (supabase && user) {
    const { data } = await supabase
      .from("startup_workspaces")
      .select("*")
      .eq("owner_id", user.id)
      .order("updated_at", { ascending: false });
    workspaces = (data as StartupWorkspace[]) || [];
  }

  return (
    <AuthenticatedShell>
      <StartupEngineClient initialWorkspaces={workspaces} initialWorkspaceId={sp.w} />
    </AuthenticatedShell>
  );
}
