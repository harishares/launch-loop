import { AuthenticatedShell } from "@/components/AuthenticatedShell";
import { ProfileDnaClient } from "@/components/ProfileDnaClient";
import { getAuthenticatedContext } from "@/lib/auth";
import type { IndividualDnaSkill } from "@/types/launchloop";

export default async function ProfilePage() {
  const { supabase, user, profile } = await getAuthenticatedContext();

  let skills: IndividualDnaSkill[] = [];
  let metrics = null;

  if (supabase && user) {
    const [skillsRes, metricsRes] = await Promise.all([
      supabase
        .from("individual_dna_skills")
        .select("*")
        .eq("user_id", user.id)
        .order("proficiency_score", { ascending: false }),
      supabase
        .from("individual_dna_metrics")
        .select("reliability_score, collaboration_count, tasks_completed, contribution_points")
        .eq("user_id", user.id)
        .single(),
    ]);
    skills = (skillsRes.data as IndividualDnaSkill[]) || [];
    metrics = metricsRes.data;
  }

  return (
    <AuthenticatedShell>
      {profile ? (
        <ProfileDnaClient
          initialProfile={profile}
          initialSkills={skills}
          metrics={metrics}
        />
      ) : (
        <div className="ll-card p-6 text-sm text-[var(--text-secondary)]">
          Sign in with Supabase configured to manage your Individual DNA profile.
        </div>
      )}
    </AuthenticatedShell>
  );
}
