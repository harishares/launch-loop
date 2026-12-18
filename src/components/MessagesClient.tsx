"use client";

import React, { useEffect, useState } from "react";
import { MessageSquare, Send } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";

interface Conversation {
  id: string;
  kind: "direct" | "project_group";
  title: string | null;
  conversation_participants?: {
    user_id: string;
    profiles: { id: string; full_name: string | null; primary_role: string } | null;
  }[];
}

interface Message {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  sender: { id: string; full_name: string | null; primary_role: string } | null;
}

export function MessagesClient({
  initialConversations,
  initialSelectedId,
  currentUserId,
}: {
  initialConversations: Conversation[];
  initialSelectedId?: string;
  currentUserId: string;
}) {
  const [conversations] = useState(initialConversations);
  const [selectedId, setSelectedId] = useState(
    initialSelectedId || initialConversations[0]?.id || ""
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!selectedId) return;
    fetch(`/api/messages?conversation_id=${encodeURIComponent(selectedId)}`)
      .then((r) => r.json())
      .then((j) => setMessages(j.messages || []))
      .catch(() => {});
  }, [selectedId]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !selectedId) return;
    setSending(true);
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversation_id: selectedId, body: draft.trim() }),
    });
    const json = await res.json();
    setSending(false);
    if (res.ok && json.message) {
      setMessages((prev) => [...prev, json.message]);
      setDraft("");
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Messages</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          One-to-one conversations and private project team channels.
        </p>
      </div>

      <div className="grid min-h-[520px] gap-4 lg:grid-cols-12">
        <div className="ll-card space-y-2 p-4 lg:col-span-4">
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-secondary)]">
              No conversations yet. Connect with people on Discover or open Team Chat inside any
              project.
            </div>
          ) : (
            conversations.map((c) => {
              const otherNames = (c.conversation_participants || [])
                .filter((p) => p.user_id !== currentUserId)
                .map((p) => p.profiles?.full_name || "Member")
                .join(", ");
              const label = c.title || otherNames || "Conversation";
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full rounded-xl border p-3 text-left text-sm transition ${
                    selectedId === c.id
                      ? "border-[var(--border-emerald)] bg-[var(--bg-surface-hover)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]"
                  }`}
                >
                  <div className="font-semibold">{label}</div>
                  <div className="text-xs capitalize text-[var(--text-muted)]">
                    {c.kind.replace("_", " ")}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="ll-card flex flex-col justify-between p-4 lg:col-span-8">
          <div className="flex-1 space-y-3 overflow-y-auto p-2">
            {!selectedId ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-sm text-[var(--text-muted)]">
                <MessageSquare size={28} className="mb-2 text-emerald-400" />
                Select a conversation to start messaging.
              </div>
            ) : messages.length === 0 ? (
              <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                No messages yet. Say hello!
              </div>
            ) : (
              messages.map((m) => {
                const mine = m.sender_id === currentUserId;
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${mine ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                        mine
                          ? "bg-emerald-500/20 text-[var(--text-primary)] border border-emerald-500/30"
                          : "bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]"
                      }`}
                    >
                      <div className="mb-1 text-[10px] text-[var(--text-muted)]">
                        {m.sender?.full_name || "Member"} · {formatRelativeTime(m.created_at)}
                      </div>
                      <p className="whitespace-pre-wrap">{m.body}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {selectedId && (
            <form onSubmit={sendMessage} className="mt-3 flex gap-2 border-t border-[var(--border-subtle)] pt-3">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message..."
                className="ll-input flex-1 px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={sending}
                className="ll-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
              >
                <Send size={14} />
                Send
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
