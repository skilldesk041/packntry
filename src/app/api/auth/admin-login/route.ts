import { NextResponse } from "next/server";
import { z } from "zod";
import { getPublicAppUrl } from "@/config/app";
import { getServerEnv } from "@/config/env";
import {
  ADMIN_PIN_HEADER,
  getAdminLoginConfig,
  matchesAdminSecret,
} from "@/server/auth/admin-login";
import { getAuth } from "@/server/auth/better-auth";
import { checkRateLimit, resetRateLimit } from "@/server/auth/rate-limit";

const credentials = z.object({
  id: z.string().min(1).max(128),
  password: z.string().min(10).max(128),
  pin: z.string().min(1).max(128).optional(),
});

function reply(status: number, body: Record<string, unknown>) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const baseUrl = getServerEnv().BETTER_AUTH_URL ?? getPublicAppUrl();
    const expectedOrigin = new URL(baseUrl).origin;
    const origin = request.headers.get("origin");
    const isDevLocalOrigin =
      process.env.NODE_ENV !== "production" &&
      origin !== null &&
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    if (origin !== expectedOrigin && !isDevLocalOrigin) {
      return reply(403, { message: "Request origin is invalid." });
    }

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rateKey = `admin-login:${ip}`;
    const rateOptions = process.env.NODE_ENV !== "production" ? { maxAttempts: 100 } : undefined;
    if (!checkRateLimit(rateKey, rateOptions).allowed) {
      return reply(429, { message: "Too many attempts. Try again later." });
    }

    const parsed = credentials.safeParse(await request.json().catch(() => null));
    const config = getAdminLoginConfig();
    if (!config) {
      return reply(503, { message: "Super Admin sign-in is currently unavailable." });
    }
    if (!parsed.success) {
      return reply(400, { message: "Enter a valid admin ID and password." });
    }

    const { id, password, pin } = parsed.data;
    const idMatches = matchesAdminSecret(id, config.id);
    const passwordMatches = matchesAdminSecret(password, config.password);
    if (!idMatches || !passwordMatches) {
      return reply(401, { message: "Invalid admin ID or password." });
    }
    if (pin === undefined) {
      return reply(200, { pinRequired: true });
    }
    if (!matchesAdminSecret(pin, config.pin)) {
      return reply(401, { message: "Invalid secret PIN." });
    }

    resetRateLimit(rateKey);

    const headers = new Headers(request.headers);
    headers.delete("content-length");
    headers.delete("cookie");
    headers.set("content-type", "application/json");
    headers.set("origin", expectedOrigin);
    headers.set(ADMIN_PIN_HEADER, pin);
    return await getAuth().handler(
      new Request(new URL("/api/auth/sign-in/email", baseUrl), {
        method: "POST",
        headers,
        body: JSON.stringify({ email: config.email, password, rememberMe: false }),
      })
    );
  } catch {
    return reply(503, { message: "Super Admin sign-in is currently unavailable." });
  }
}
