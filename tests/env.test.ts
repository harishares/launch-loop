import { describe, expect, it } from "vitest";
import { getServerIntegrationStatus, isSupabaseConfigured } from "@/lib/env";

describe("Environment configuration safety", () => {
  it("detects unconfigured Supabase placeholders cleanly without crashing", () => {
    expect(typeof isSupabaseConfigured()).toBe("boolean");
    const status = getServerIntegrationStatus();
    expect(status).toHaveProperty("supabaseConfigured");
    expect(status).toHaveProperty("aiConfigured");
    expect(status).toHaveProperty("aiProvider");
  });
});
