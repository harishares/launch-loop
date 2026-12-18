import { AuthenticatedShell } from "@/components/AuthenticatedShell";
import { FormationClient } from "@/components/FormationClient";
import { getAuthenticatedContext } from "@/lib/auth";
import type { BusinessFormation } from "@/types/capital";

export default async function FormationPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const { supabase, user } = await getAuthenticatedContext();

  let formations: BusinessFormation[] = [];
  let documents: never[] = [];
  let messages: never[] = [];

  if (supabase && user) {
    const { data: fData } = await supabase
      .from("business_formations")
      .select("*")
      .eq("owner_id", user.id)
      .order("updated_at", { ascending: false });
    formations = (fData as BusinessFormation[]) || [];

    const ids = formations.map((f) => f.id);
    if (ids.length > 0) {
      const [docsRes, msgsRes] = await Promise.all([
        supabase.from("formation_documents").select("*").in("formation_id", ids).order("created_at"),
        supabase.from("formation_messages").select("*").in("formation_id", ids).order("created_at"),
      ]);
      documents = (docsRes.data as never[]) || [];
      messages = (msgsRes.data as never[]) || [];
    }
  }

  return (
    <AuthenticatedShell>
      <FormationClient
        initialFormations={formations}
        initialDocuments={documents}
        initialMessages={messages}
        initialTab={sp.tab}
      />
    </AuthenticatedShell>
  );
}
