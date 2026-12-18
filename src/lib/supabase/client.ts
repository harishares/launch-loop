"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getPublicSupabaseEnv, isSupabaseConfigured } from "@/lib/env";

let cachedClient: ReturnType<typeof createBrowserClient> | null = null;

export function createClient() {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (cachedClient) return cachedClient;
  const { url, anonKey } = getPublicSupabaseEnv();
  cachedClient = createBrowserClient(url, anonKey);
  return cachedClient;
}
