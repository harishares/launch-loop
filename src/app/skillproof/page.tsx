import { AuthenticatedShell } from "@/components/AuthenticatedShell";
import { SkillProofClient } from "@/components/SkillProofClient";
import { getAuthenticatedContext } from "@/lib/auth";

export default async function SkillProofPage() {
  const { supabase, user } = await getAuthenticatedContext();
  let assessments: never[] = [];

  if (supabase && user) {
    const { data } = await supabase
      .from("skillproof_assessments")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    assessments = (data as never[]) || [];
  }

  return (
    <AuthenticatedShell>
      <SkillProofClient initialAssessments={assessments} />
    </AuthenticatedShell>
  );
}
