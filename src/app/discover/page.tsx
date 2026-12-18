import { AuthenticatedShell } from "@/components/AuthenticatedShell";
import { DiscoverClient } from "@/components/DiscoverClient";
import { getAuthenticatedContext } from "@/lib/auth";

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const { user } = await getAuthenticatedContext();

  return (
    <AuthenticatedShell>
      <DiscoverClient initialQuery={sp.q || ""} isAuthenticated={Boolean(user)} />
    </AuthenticatedShell>
  );
}
