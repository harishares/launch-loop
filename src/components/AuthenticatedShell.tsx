import React from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { SetupBanner } from "@/components/SetupBanner";
import { getAuthenticatedContext } from "@/lib/auth";
import { getServerIntegrationStatus } from "@/lib/env";
import type { Project } from "@/types/launchloop";

export async function AuthenticatedShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const status = getServerIntegrationStatus();
  const { supabase, user, profile } = await getAuthenticatedContext();

  if (!supabase) {
    return (
      <AppShell profile={null} unreadNotifications={0}>
        <div className="space-y-4">
          <SetupBanner
            supabaseConfigured={status.supabaseConfigured}
            aiConfigured={status.aiConfigured}
            aiProvider={status.aiProvider}
          />
          <div className="ll-card p-6 text-sm text-[var(--text-secondary)]">
            Configure Supabase in <code>.env.local</code> and run the SQL migrations in{" "}
            <code>supabase/migrations/</code> to load your live workspace.
          </div>
        </div>
      </AppShell>
    );
  }

  if (!user) {
    redirect("/auth/login");
  }

  const [{ data: projects }, { count: unreadCount }] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .eq("owner_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(1),
    supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_read", false),
  ]);

  const activeProject = (projects?.[0] as Project | undefined) ?? null;

  return (
    <AppShell
      profile={profile}
      activeProject={activeProject}
      unreadNotifications={unreadCount ?? 0}
    >
      {!status.aiConfigured && (
        <div className="mb-5">
          <SetupBanner
            supabaseConfigured={status.supabaseConfigured}
            aiConfigured={status.aiConfigured}
            aiProvider={status.aiProvider}
          />
        </div>
      )}
      {children}
    </AppShell>
  );
}
