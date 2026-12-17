import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";
import { EnvValidationError } from "@/config/env";
import { getAuth } from "@/server/auth/better-auth";
import { toSafeErrorResponse } from "@/server/errors";

function handleAuthRouteError(error: unknown) {
  if (error instanceof EnvValidationError) {
    return NextResponse.json(
      {
        error: {
          code: "SERVICE_UNAVAILABLE",
          message:
            "Authentication database is not configured yet. Set DATABASE_URL in .env.local and run migrations.",
        },
      },
      { status: 503 }
    );
  }
  const safe = toSafeErrorResponse(error);
  return NextResponse.json(safe.body, { status: safe.statusCode });
}

export async function GET(request: Request) {
  try {
    const handler = toNextJsHandler(getAuth());
    return await handler.GET(request);
  } catch (error) {
    return handleAuthRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const handler = toNextJsHandler(getAuth());
    return await handler.POST(request);
  } catch (error) {
    return handleAuthRouteError(error);
  }
}
