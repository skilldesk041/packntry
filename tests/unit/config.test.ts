import { describe, expect, it } from "vitest";
import { APP_DEFAULTS, APP_IDENTITY } from "@/config/app";
import { EnvValidationError, parseServerEnv } from "@/config/env";
import { PORTALS, PORTAL_LIST } from "@/config/portals";

describe("Application & Environment Configuration", () => {
  it("provides India-oriented regional defaults", () => {
    expect(APP_IDENTITY.name).toBe("Packntry");
    expect(APP_DEFAULTS.locale).toBe("en-IN");
    expect(APP_DEFAULTS.currency).toBe("INR");
    expect(APP_DEFAULTS.displayTimezone).toBe("Asia/Kolkata");
    expect(APP_DEFAULTS.databaseTimezone).toBe("UTC");
  });

  it("parses minimal environment with safe defaults", () => {
    const parsed = parseServerEnv({ NODE_ENV: "test" });
    expect(parsed.NODE_ENV).toBe("test");
    expect(parsed.NEXT_PUBLIC_APP_NAME).toBe("Packntry");
    expect(parsed.NEXT_PUBLIC_DEFAULT_LOCALE).toBe("en-IN");
    expect(parsed.NEXT_PUBLIC_DEFAULT_CURRENCY).toBe("INR");
    expect(parsed.NEXT_PUBLIC_DISPLAY_TIMEZONE).toBe("Asia/Kolkata");
    expect(parsed.LOG_LEVEL).toBe("info");
  });

  it("rejects invalid NEXT_PUBLIC_APP_URL values", () => {
    expect(() =>
      parseServerEnv({
        NODE_ENV: "development",
        NEXT_PUBLIC_APP_URL: "not-a-valid-url",
      })
    ).toThrowError(EnvValidationError);
  });

  it("defines all five approved portals with Phase 01 availability boundaries", () => {
    expect(PORTAL_LIST).toHaveLength(5);
    expect(PORTALS.public.routePrefix).toBe("/");
    expect(PORTALS.public.availability).toBe("active");

    const privatePortals = [PORTALS.customer, PORTALS.factory, PORTALS.saas, PORTALS.su];
    for (const portal of privatePortals) {
      expect(portal.availability).toBe("unavailable");
      expect(portal.unavailableReason).toBeTruthy();
    }
  });
});
