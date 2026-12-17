import { describe, expect, it } from "vitest";
import { GET as healthGet } from "@/app/api/health/route";
import { PORTALS } from "@/config/portals";

describe("Health Endpoint & Portal Route Boundaries", () => {
  it("returns honest health status without fake database connectivity", async () => {
    const response = await healthGet();
    expect(response.status).toBe(200);

    const payload = (await response.json()) as Record<string, unknown>;
    expect(payload.status).toBe("ok");
    expect(payload.service).toBe("Packntry");
    expect(payload.database).toBe("not_configured");
    expect(typeof payload.timestampUtc).toBe("string");
  });

  it("keeps manufacturing/commerce and SaaS domains separated in portal definitions", () => {
    expect(PORTALS.factory.domain).toBe("manufacturing_commerce");
    expect(PORTALS.customer.domain).toBe("manufacturing_commerce");
    expect(PORTALS.saas.domain).toBe("saas");
    expect(PORTALS.su.domain).toBe("platform");
  });
});
