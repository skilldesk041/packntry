import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/auth/admin-login/route";
import { resetServerEnvCache } from "@/config/env";
import { resetRateLimitBuckets } from "@/server/auth/rate-limit";

const { signIn } = vi.hoisted(() => ({ signIn: vi.fn<(request: Request) => Promise<Response>>() }));
vi.mock("@/server/auth/better-auth", () => ({ getAuth: () => ({ handler: signIn }) }));

const origin = "https://packntry.example";
const account = { id: "test-admin", password: "test-password-only", pin: "test-secret-pin-only" };

function submit(body: Record<string, string>, requestOrigin = origin) {
  return POST(
    new Request(`${origin}/api/auth/admin-login`, {
      method: "POST",
      headers: {
        origin: requestOrigin,
        "content-type": "application/json",
        cookie: "old-session=old",
      },
      body: JSON.stringify(body),
    })
  );
}

describe("Super Admin PIN login", () => {
  beforeEach(() => {
    vi.stubEnv("BETTER_AUTH_URL", origin);
    vi.stubEnv("SUPER_ADMIN_EMAIL", "test-admin@example.com");
    vi.stubEnv("SUPER_ADMIN_ID", account.id);
    vi.stubEnv("SUPER_ADMIN_PASSWORD", account.password);
    vi.stubEnv("SUPER_ADMIN_PIN", account.pin);
    resetServerEnvCache();
    resetRateLimitBuckets();
    signIn.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetServerEnvCache();
  });

  it("validates credentials before prompting and issues no session at that step", async () => {
    const { id, password } = account;
    expect((await submit({ id, password: "incorrect-password" })).status).toBe(401);
    const response = await submit({ id, password });
    expect(await response.json()).toEqual({ pinRequired: true });
    expect(response.headers.has("set-cookie")).toBe(false);
    expect(signIn).not.toHaveBeenCalled();
  });

  it("rejects invalid PINs and cross-origin requests before invoking Better Auth", async () => {
    expect((await submit({ ...account, pin: "incorrect-pin" })).status).toBe(401);
    expect((await submit(account, "https://other.example")).status).toBe(403);
    expect(signIn).not.toHaveBeenCalled();
  });

  it("passes Better Auth's authenticator challenge back to the browser", async () => {
    signIn.mockResolvedValue(
      Response.json(
        { twoFactorRedirect: true },
        { headers: { "set-cookie": "better-auth.two_factor=challenge; HttpOnly" } }
      )
    );
    const response = await submit(account);
    expect(await response.json()).toEqual({ twoFactorRedirect: true });
    expect(response.headers.get("set-cookie")).toContain("two_factor=challenge");
    const [request] = signIn.mock.calls[0]!;
    expect(new URL(request.url).pathname).toBe("/api/auth/sign-in/email");
    expect(request.headers.get("x-packntry-admin-pin")).toBe(account.pin);
    expect(request.headers.has("cookie")).toBe(false);
    expect(await request.json()).toMatchObject({
      email: "test-admin@example.com",
      password: account.password,
    });
  });
});
