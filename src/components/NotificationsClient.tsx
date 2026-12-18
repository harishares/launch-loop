"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, UserCheck } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
}

interface ConnectionRow {
  id: string;
  status: string;
  message: string | null;
  requester: { id: string; full_name: string | null; primary_role: string } | null;
}

export function NotificationsClient({
  initialNotifications,
  pendingConnections,
}: {
  initialNotifications: NotificationRow[];
  pendingConnections: ConnectionRow[];
}) {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [connections, setConnections] = useState(pendingConnections);

  const markAllRead = async () => {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    if (res.ok) {
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    }
  };

  const handleConnection = async (id: string, status: "accepted" | "rejected") => {
    const res = await fetch("/api/connections", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setConnections((prev) => prev.filter((c) => c.id !== id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications &amp; Requests</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Connections, project applications, tasks, milestones, SkillProof, and AI analyses.
          </p>
        </div>
        <button
          type="button"
          onClick={markAllRead}
          className="ll-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium"
        >
          <CheckCheck size={14} />
          Mark all read
        </button>
      </div>

      {connections.length > 0 && (
        <div className="ll-card space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <UserCheck size={16} className="text-emerald-400" />
            Pending Connection Requests
          </h2>
          {connections.map((c) => (
            <div
              key={c.id}
              className="ll-card-elevated flex flex-wrap items-center justify-between gap-3 p-3.5 text-sm"
            >
              <div>
                <div className="font-semibold">{c.requester?.full_name || "Member"}</div>
                <div className="text-xs capitalize text-[var(--text-muted)]">
                  {c.requester?.primary_role}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleConnection(c.id, "rejected")}
                  className="ll-btn-secondary rounded-lg px-3 py-1 text-xs"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => handleConnection(c.id, "accepted")}
                  className="ll-btn-primary rounded-lg px-3 py-1 text-xs"
                >
                  Accept
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="ll-card p-5">
        {notifications.length === 0 ? (
          <div className="py-12 text-center text-sm text-[var(--text-secondary)]">
            <Bell className="mx-auto mb-2 h-8 w-8 text-emerald-400" />
            You&apos;re all caught up—no notifications yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-4 text-sm transition ${
                  n.is_read
                    ? "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] opacity-75"
                    : "border-[var(--border-emerald)] bg-emerald-500/10"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold">{n.title}</div>
                    {n.body && (
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">{n.body}</p>
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
                    {formatRelativeTime(n.created_at)}
                  </span>
                </div>
                {n.link_url && (
                  <Link
                    href={n.link_url}
                    className="mt-2 inline-block text-xs font-medium text-emerald-400 hover:underline"
                  >
                    Open →
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
