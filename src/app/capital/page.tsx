import { AuthenticatedShell } from "@/components/AuthenticatedShell";
import { CapitalClient } from "@/components/CapitalClient";
import { getAuthenticatedContext } from "@/lib/auth";
import type { CapitalListing } from "@/types/capital";

export default async function CapitalPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const { supabase, user } = await getAuthenticatedContext();

  let listings: CapitalListing[] = [];
  let commitments: never[] = [];
  let ownership: never[] = [];
  let transfers: never[] = [];

  if (supabase && user) {
    const [listRes, commRes, ownRes, transRes] = await Promise.all([
      supabase.from("capital_listings").select("*").order("updated_at", { ascending: false }),
      supabase
        .from("capital_commitments")
        .select("*, capital_listings(business_name, industry, compliance_status)")
        .order("created_at", { ascending: false }),
      supabase
        .from("capital_ownership_records")
        .select("*, capital_listings(business_name, industry)")
        .order("created_at", { ascending: false }),
      supabase
        .from("capital_transfer_requests")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    listings = (listRes.data as CapitalListing[]) || [];
    commitments = (commRes.data as never[]) || [];
    ownership = (ownRes.data as never[]) || [];
    transfers = (transRes.data as never[]) || [];
  }

  return (
    <AuthenticatedShell>
      {user ? (
        <CapitalClient
          initialListings={listings}
          initialCommitments={commitments}
          initialOwnership={ownership}
          initialTransfers={transfers}
          currentUserId={user.id}
          initialTab={sp.tab}
        />
      ) : (
        <div className="ll-card p-6 text-sm text-[var(--text-secondary)]">
          Sign in to access LaunchLoop Capital.
        </div>
      )}
    </AuthenticatedShell>
  );
}
