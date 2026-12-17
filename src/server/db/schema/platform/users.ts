import { sql } from "drizzle-orm";
import { boolean, check, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { platformSchema } from "@/server/db/schema/namespaces";

export const USER_STATUSES = ["pending", "active", "suspended", "deactivated"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const users = platformSchema.table(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    emailNormalized: text("email_normalized").notNull(),
    displayName: text("display_name"),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
    status: text("status").$type<UserStatus>().notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_platform_users_email_normalized").on(table.emailNormalized),
    check(
      "chk_platform_users_status",
      sql`${table.status} IN ('pending', 'active', 'suspended', 'deactivated')`
    ),
    check(
      "chk_platform_users_email_normalized",
      sql`${table.emailNormalized} = lower(btrim(${table.email})) AND ${table.emailNormalized} <> ''`
    ),
  ]
);

export type UserRecord = typeof users.$inferSelect;
export type NewUserRecord = typeof users.$inferInsert;
