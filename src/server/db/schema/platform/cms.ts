import { sql } from "drizzle-orm";
import { check, jsonb, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { platformSchema } from "@/server/db/schema/namespaces";

export const PUBLICATION_STATUSES = ["draft", "published", "archived"] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

export interface CmsSectionData {
  id: string;
  heading: string;
  body: string;
}

export const cmsPages = platformSchema.table(
  "cms_pages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    summary: text("summary"),
    sections: jsonb("sections").$type<CmsSectionData[]>().notNull().default([]),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    status: text("status").$type<PublicationStatus>().notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_platform_cms_pages_slug").on(table.slug),
    check(
      "chk_platform_cms_pages_status",
      sql`${table.status} IN ('draft', 'published', 'archived')`
    ),
  ]
);

export const siteSettings = platformSchema.table(
  "site_settings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    key: text("key").notNull(),
    value: jsonb("value").$type<Record<string, unknown>>().notNull().default({}),
    status: text("status").$type<PublicationStatus>().notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_platform_site_settings_key").on(table.key),
    check(
      "chk_platform_site_settings_status",
      sql`${table.status} IN ('draft', 'published', 'archived')`
    ),
  ]
);
