import { defineConfig } from "drizzle-kit";

const migrationUrl = process.env.DATABASE_MIGRATION_URL || process.env.DATABASE_URL || "";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema/index.ts",
  out: "./drizzle",
  schemaFilter: ["platform", "manufacturing", "saas", "audit"],
  strict: true,
  verbose: true,
  dbCredentials: {
    url: migrationUrl,
  },
});
