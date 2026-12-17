import { pgSchema } from "drizzle-orm/pg-core";

export const platformSchema = pgSchema("platform");
export const manufacturingSchema = pgSchema("manufacturing");
export const saasSchema = pgSchema("saas");
export const auditSchema = pgSchema("audit");
