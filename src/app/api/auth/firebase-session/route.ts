import { NextResponse } from "next/server";
import { z } from "zod";
import { EnvValidationError, isProduction } from "@/config/env";
import {
  createFirebaseDatabaseSession,
  FIREBASE_SESSION_COOKIE,
  revokeFirebaseSessionFromHeaders,
} from "@/server/auth/firebase-session";
import { toSafeErrorResponse } from "@/server/errors";

const bodySchema = z.object({
  idToken: z.string().min(20).max(8192),
  portal: z.enum(["customer", "factory", "saas"]).optional(),
  intent: z.enum(["login", "customer_register"]).optional(),
});

export async function POST(request: Request) {
  try {
    const json = (await request.json()) as unknown;
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Valid Firebase ID token is required." } },
        { status: 400 }
      );
    }

    const result = await createFirebaseDatabaseSession({
      idToken: parsed.data.idToken,
      portal: parsed.data.portal,
      intent: parsed.data.intent,
      ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
      userAgent: request.headers.get("user-agent") || null,
    });

    const response = NextResponse.json({
      ok: true,
      emailVerified: result.emailVerified,
      hasFactoryAccess: result.hasFactoryAccess,
      isPlatformAdmin: result.isPlatformAdmin,
      customerTier: result.customerTier,
    });

    response.cookies.set(FIREBASE_SESSION_COOKIE, result.signedCookieValue, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction(),
      path: "/",
      expires: result.expiresAt,
    });

    return response;
  } catch (error) {
    if (error instanceof EnvValidationError) {
      return NextResponse.json(
        {
          error: {
            code: "SERVICE_UNAVAILABLE",
            message: "Server database or auth secret is not configured.",
          },
        },
        { status: 503 }
      );
    }
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, { status: safe.statusCode });
  }
}

export async function DELETE(request: Request) {
  await revokeFirebaseSessionFromHeaders(request.headers);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(FIREBASE_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction(),
    path: "/",
    maxAge: 0,
  });
  return response;
}
