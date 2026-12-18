import { AuthenticatedShell } from "@/components/AuthenticatedShell";
import { MessagesClient } from "@/components/MessagesClient";
import { getAuthenticatedContext } from "@/lib/auth";

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  const sp = await searchParams;
  const { supabase, user } = await getAuthenticatedContext();

  let conversations: never[] = [];
  if (supabase && user) {
    const { data } = await supabase
      .from("conversation_participants")
      .select(
        "conversation:conversations(*, conversation_participants(user_id, profiles(id, full_name, primary_role)))"
      )
      .eq("user_id", user.id);

    conversations = ((data || []).map((m) => m.conversation).filter(Boolean) as never[]) || [];
  }

  return (
    <AuthenticatedShell>
      {user ? (
        <MessagesClient
          initialConversations={conversations}
          initialSelectedId={sp.c}
          currentUserId={user.id}
        />
      ) : (
        <div className="ll-card p-6 text-sm text-[var(--text-secondary)]">
          Sign in to access LaunchLoop messaging.
        </div>
      )}
    </AuthenticatedShell>
  );
}
