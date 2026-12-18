import { NextResponse } from "next/server";
import { getServerIntegrationStatus } from "@/lib/env";

export async function GET() {
  const status = getServerIntegrationStatus();
  return NextResponse.json({
    ok: true,
    service: "launchloop",
    integrations: status,
    timestamp: new Date().toISOString(),
  });
}
