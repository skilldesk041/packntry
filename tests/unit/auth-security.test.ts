import { describe, expect, it } from "vitest";
import { EnvValidationError, requireAuthSecret, resetServerEnvCache } from "@/config/env";
import {
  PERMISSION_CODES,
  ROLE_CODES,
  ROLE_PERMISSION_MATRIX,
  isSafeRedirectPath,
  sanitizeRedirectPath,
} from "@/server/auth/constants";
import { sendTransactionalAuthEmail } from "@/server/auth/email";
import { hashInvitationToken } from "@/server/auth/invitations";
import { checkRateLimit, resetRateLimitBuckets } from "@/server/auth/rate-limit";

describe("Phase 03 Authentication & Security Unit Controls", () => {
  it("prevents open redirects and sanitizes redirect targets", () => {
    expect(isSafeRedirectPath("/customer")).toBe(true);
    expect(isSafeRedirectPath("/factory?tab=orders")).toBe(true);

    expect(isSafeRedirectPath("//evil.com")).toBe(false);
    expect(isSafeRedirectPath("https://evil.com")).toBe(false);
    expect(isSafeRedirectPath("javascript:alert(1)")).toBe(false);
    expect(isSafeRedirectPath("/ok\r\nSet-Cookie: bad")).toBe(false);

    expect(sanitizeRedirectPath("https://evil.com", "/customer")).toBe("/customer");
    expect(sanitizeRedirectPath("/saas", "/customer")).toBe("/saas");
  });

  it("enforces bounded sliding-window rate limiting", () => {
    resetRateLimitBuckets();
    const key = "login:127.0.0.1";
    const t0 = 1_000_000;

    expect(checkRateLimit(key, { windowMs: 60_000, maxAttempts: 2, now: t0 }).allowed).toBe(true);
    expect(checkRateLimit(key, { windowMs: 60_000, maxAttempts: 2, now: t0 + 100 }).allowed).toBe(
      true
    );
    const blocked = checkRateLimit(key, { windowMs: 60_000, maxAttempts: 2, now: t0 + 200 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);

    // Resets after window elapses
    expect(
      checkRateLimit(key, { windowMs: 60_000, maxAttempts: 2, now: t0 + 60_001 }).allowed
    ).toBe(true);
  });

  it("never fakes email delivery when EMAIL_PROVIDER is unconfigured", async () => {
    const result = await sendTransactionalAuthEmail({
      to: "user@example.com",
      subject: "Verify",
      actionType: "email_verification",
    });
    expect(result.accepted).toBe(false);
    expect(result.reason).toBe("EMAIL_PROVIDER_UNCONFIGURED");
  });

  it("maintains strict role-permission isolation across domains", () => {
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_EMPLOYEE]).not.toContain(
      PERMISSION_CODES.FACTORY_MEMBERS_MANAGE
    );
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_OWNER]).not.toContain(
      PERMISSION_CODES.PLATFORM_ROLES_MANAGE
    );
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.CUSTOMER_RETAIL]).not.toContain(
      PERMISSION_CODES.FACTORY_PORTAL_ACCESS
    );
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.SAAS_OWNER]).not.toContain(
      PERMISSION_CODES.FACTORY_PORTAL_ACCESS
    );
  });

  it("hashes invitation tokens deterministically without storing raw tokens", () => {
    const raw = "raw-secret-token-value";
    const hash = hashInvitationToken(raw);
    expect(hash).toHaveLength(64);
    expect(hash).not.toBe(raw);
    expect(hashInvitationToken(raw)).toBe(hash);
  });

  it("requires a minimum 32-char BETTER_AUTH_SECRET", () => {
    const prev = process.env.BETTER_AUTH_SECRET;
    try {
      delete process.env.BETTER_AUTH_SECRET;
      resetServerEnvCache();
      expect(() => requireAuthSecret()).toThrowError(EnvValidationError);

      process.env.BETTER_AUTH_SECRET = "too-short";
      resetServerEnvCache();
      expect(() => requireAuthSecret()).toThrowError(EnvValidationError);

      process.env.BETTER_AUTH_SECRET = "a".repeat(32);
      resetServerEnvCache();
      expect(requireAuthSecret()).toBe("a".repeat(32));
    } finally {
      if (prev === undefined) delete process.env.BETTER_AUTH_SECRET;
      else process.env.BETTER_AUTH_SECRET = prev;
      resetServerEnvCache();
    }
  });
});
