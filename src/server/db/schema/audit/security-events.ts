import { sql } from "drizzle-orm";
import { check, index, jsonb, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { auditSchema } from "@/server/db/schema/namespaces";

export const AUDIT_OUTCOMES = ["success", "failure", "denied"] as const;
export type AuditOutcome = (typeof AUDIT_OUTCOMES)[number];

export const securityEvents = auditSchema.table(
  "security_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventType: text("event_type").notNull(),
    actorUserId: uuid("actor_user_id"),
    organizationId: uuid("organization_id"),
    targetId: text("target_id"),
    outcome: text("outcome").$type<AuditOutcome>().notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_audit_security_events_created_at").on(table.createdAt),
    index("idx_audit_security_events_actor_user_id").on(table.actorUserId),
    index("idx_audit_security_events_org_id").on(table.organizationId),
    check(
      "chk_audit_security_events_outcome",
      sql`${table.outcome} IN ('success', 'failure', 'denied')`
    ),
  ]
);
