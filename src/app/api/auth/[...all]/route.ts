import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/server/auth/better-auth";
import { toSafeErrorResponse } from "@/server/errors";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const handler = toNextJsHandler(getAuth());
    return await handler.GET(request);
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, { status: safe.statusCode });
  }
}

export async function POST(request: Request) {
  try {
    const handler = toNextJsHandler(getAuth());
    return await handler.POST(request);
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, { status: safe.statusCode });
  }
}
