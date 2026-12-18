import { AuthenticatedShell } from "@/components/AuthenticatedShell";
import { NotificationsClient } from "@/components/NotificationsClient";
import { getAuthenticatedContext } from "@/lib/auth";

export default async function NotificationsPage() {
  const { supabase, user } = await getAuthenticatedContext();

  let notifications: never[] = [];
  let pendingConnections: never[] = [];

  if (supabase && user) {
    const [notifRes, connRes] = await Promise.all([
      supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("connections")
        .select("id, status, message, requester:profiles!connections_requester_id_fkey(id, full_name, primary_role)")
        .eq("recipient_id", user.id)
        .eq("status", "pending"),
    ]);
    notifications = (notifRes.data as never[]) || [];
    pendingConnections = (connRes.data as never[]) || [];
  }

  return (
    <AuthenticatedShell>
      <NotificationsClient
        initialNotifications={notifications}
        pendingConnections={pendingConnections}
      />
    </AuthenticatedShell>
  );
}
