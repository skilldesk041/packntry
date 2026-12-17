import { describe, expect, it } from "vitest";
import {
  EnvValidationError,
  parseServerEnv,
  requireDatabaseUrl,
  requireTestDatabaseUrl,
  resetServerEnvCache,
} from "@/config/env";
import { checkDatabaseHealth } from "@/server/db/health";
import { buildPoolConfig } from "@/server/db/pool";
import {
  MEMBERSHIP_STATUSES,
  ORGANIZATION_STATUSES,
  ORGANIZATION_TYPES,
  USER_STATUSES,
  auditSchema,
  manufacturingSchema,
  organizationMemberships,
  organizations,
  platformSchema,
  saasSchema,
  users,
} from "@/server/db/schema";

describe("Phase 02 Database Configuration & Schema Foundation", () => {
  it("validates database URLs and pool defaults in server env", () => {
    const parsed = parseServerEnv({
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://packntry_app:secret@localhost:5432/packntry_dev",
      TEST_DATABASE_URL: "postgresql://packntry_tester:secret@localhost:5432/packntry_test",
    });

    expect(parsed.DB_POOL_MAX).toBe(5);
    expect(parsed.DB_IDLE_TIMEOUT_MS).toBe(30000);
    expect(parsed.DB_CONNECTION_TIMEOUT_MS).toBe(5000);
    expect(parsed.DB_STATEMENT_TIMEOUT_MS).toBe(15000);
    expect(parsed.DB_SSL_MODE).toBe("disable");

    expect(() =>
      parseServerEnv({
        NODE_ENV: "test",
        DATABASE_URL: "mysql://user:pass@localhost:3306/db",
      })
    ).toThrowError(EnvValidationError);
  });

  it("enforces isolated test database identity", () => {
    const prevDb = process.env.DATABASE_URL;
    const prevTestDb = process.env.TEST_DATABASE_URL;

    try {
      delete process.env.DATABASE_URL;
      delete process.env.TEST_DATABASE_URL;
      resetServerEnvCache();

      expect(() => requireDatabaseUrl()).toThrowError(EnvValidationError);
      expect(() => requireTestDatabaseUrl()).toThrowError(EnvValidationError);

      process.env.DATABASE_URL = "postgresql://u:p@localhost:5432/packntry_dev";
      process.env.TEST_DATABASE_URL = "postgresql://u:p@localhost:5432/packntry_dev";
      resetServerEnvCache();
      expect(() => requireTestDatabaseUrl()).toThrowError(EnvValidationError);

      process.env.TEST_DATABASE_URL = "postgresql://u:p@localhost:5432/packntry_test";
      resetServerEnvCache();
      expect(requireTestDatabaseUrl()).toContain("packntry_test");
    } finally {
      if (prevDb === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = prevDb;
      if (prevTestDb === undefined) delete process.env.TEST_DATABASE_URL;
      else process.env.TEST_DATABASE_URL = prevTestDb;
      resetServerEnvCache();
    }
  });

  it("builds bounded pool configuration without opening connections on import", () => {
    const cfg = buildPoolConfig("postgresql://packntry_app:pw@localhost:5432/packntry_dev");
    expect(cfg.max).toBe(5);
    expect(cfg.idleTimeoutMillis).toBe(30000);
    expect(cfg.connectionTimeoutMillis).toBe(5000);
    expect(cfg.statement_timeout).toBe(15000);
    expect(cfg.ssl).toBe(false);
  });

  it("reports not_configured from checkDatabaseHealth when DATABASE_URL is unset", async () => {
    const prevDb = process.env.DATABASE_URL;
    try {
      delete process.env.DATABASE_URL;
      resetServerEnvCache();
      const health = await checkDatabaseHealth();
      expect(health).toEqual({
        configured: false,
        status: "not_configured",
      });
    } finally {
      if (prevDb === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = prevDb;
      resetServerEnvCache();
    }
  });

  it("defines separated PostgreSQL schemas and foundational platform tables", () => {
    expect(platformSchema.schemaName).toBe("platform");
    expect(manufacturingSchema.schemaName).toBe("manufacturing");
    expect(saasSchema.schemaName).toBe("saas");
    expect(auditSchema.schemaName).toBe("audit");

    expect(users).toBeDefined();
    expect(organizations).toBeDefined();
    expect(organizationMemberships).toBeDefined();
    expect(USER_STATUSES).toEqual(["pending", "active", "suspended", "deactivated"]);
    expect(ORGANIZATION_TYPES).toEqual([
      "packntry_internal",
      "customer_business",
      "saas_workspace",
    ]);
    expect(ORGANIZATION_STATUSES).toEqual(["active", "suspended", "archived"]);
    expect(MEMBERSHIP_STATUSES).toEqual(["invited", "active", "suspended", "removed"]);
  });
});
