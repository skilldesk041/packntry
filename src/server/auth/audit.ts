import "server-only";
import { getDb } from "@/server/db/client";
import { securityEvents, type AuditOutcome } from "@/server/db/schema";
import { logger, redactSensitiveData } from "@/server/logger";

export interface RecordSecurityEventInput {
  eventType: string;
  actorUserId?: string | null;
  organizationId?: string | null;
  targetId?: string | null;
  outcome: AuditOutcome;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Appends a sanitized security audit event to `audit.security_events`.
 * Never stores passwords, raw tokens, or MFA secrets.
 */
export async function recordSecurityEvent(input: RecordSecurityEventInput): Promise<void> {
  const sanitizedMetadata = input.metadata
    ? (redactSensitiveData(input.metadata) as Record<string, unknown>)
    : undefined;

  try {
    const db = getDb();
    await db.insert(securityEvents).values({
      eventType: input.eventType,
      actorUserId: input.actorUserId ?? null,
      organizationId: input.organizationId ?? null,
      targetId: input.targetId ?? null,
      outcome: input.outcome,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
      metadata: sanitizedMetadata ?? null,
    });
  } catch (error) {
    logger.warn("Failed to persist security audit event", {
      eventType: input.eventType,
      outcome: input.outcome,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
  }
}
