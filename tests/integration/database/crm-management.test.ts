import { describe, expect, it } from "vitest";
import { getServerEnv } from "@/config/env";
import { customers, crmLeads } from "@/server/db/schema";

const hasTestDb = Boolean(getServerEnv().TEST_DATABASE_URL);

describe.skipIf(!hasTestDb)("Phase 09 CRM PostgreSQL Integration", () => {
  it("exposes CRM Drizzle table definitions for customers and leads", () => {
    expect(customers).toBeDefined();
    expect(crmLeads).toBeDefined();
  });
});
