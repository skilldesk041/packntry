import { NextResponse } from "next/server";
import { getServerEnv } from "@/config/env";
import { checkDatabaseHealth } from "@/server/db/health";
import { toSafeErrorResponse } from "@/server/errors";

export async function GET() {
  try {
    const env = getServerEnv();
    const dbHealth = await checkDatabaseHealth();
    const isReady = dbHealth.status !== "unavailable";

    return NextResponse.json(
      {
        status: isReady ? "ok" : "degraded",
        service: env.NEXT_PUBLIC_APP_NAME,
        environment: env.NODE_ENV,
        timestampUtc: new Date().toISOString(),
        database: dbHealth.status,
        ...(dbHealth.latencyMs !== undefined ? { databaseLatencyMs: dbHealth.latencyMs } : {}),
      },
      {
        status: isReady ? 200 : 503,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  }
}
