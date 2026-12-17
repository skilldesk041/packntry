import "server-only";
import { and, count, desc, eq, ilike, ne, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getServerEnv } from "@/config/env";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES, ROLE_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import {
  approvalDecisions,
  approvalPolicies,
  approvalRequests,
  factoryDepartments,
  factoryEmployees,
  factoryProfiles,
  invitations,
  membershipRoles,
  organizationMemberships,
  roles,
  securityEvents,
} from "@/server/db/schema";
import { withTransaction, type DatabaseTransaction } from "@/server/db/transaction";
import { AuthorizationError, NotFoundError, ValidationError } from "@/server/errors";
import {
  isValidApprovalTransition,
  wouldCreateReportingCycle,
  type approvalDecisionSchema,
  type approvalRequestSubmitSchema,
  type factoryDepartmentCreateSchema,
  type factoryDepartmentUpdateSchema,
  type factoryEmployeeStatusSchema,
  type factoryEmployeeUpdateSchema,
  type factorySelfProfileUpdateSchema,
  type factorySettingsUpdateSchema,
} from "@/validations/factory";
import type { z } from "zod";

function hasDb(): boolean {
  try {
    return Boolean(getServerEnv().DATABASE_URL);
  } catch {
    return false;
  }
}

/**
 * Concurrency-safe employee code generator using row lock on `factory_profiles.next_employee_seq`.
 */
export async function generateNextEmployeeCode(
  tx: DatabaseTransaction,
  organizationId: string
): Promise<string> {
  const res = await tx.execute(sql`
    SELECT id, employee_code_prefix, next_employee_seq
    FROM manufacturing.factory_profiles
    WHERE organization_id = ${organizationId}
    FOR UPDATE
  `);
  const row = res.rows[0] as
    { id: string; employee_code_prefix: string; next_employee_seq: number } | undefined;

  if (!row) {
    throw new ValidationError(
      "Factory profile must be provisioned before generating employee codes."
    );
  }

  const code = `${row.employee_code_prefix}-${String(row.next_employee_seq).padStart(4, "0")}`;
  await tx
    .update(factoryProfiles)
    .set({ nextEmployeeSeq: row.next_employee_seq + 1 })
    .where(eq(factoryProfiles.id, row.id));

  return code;
}

export async function getFactoryOverview(organizationId: string) {
  if (!hasDb()) return { configured: false, metrics: null, recentActivity: [] };
  const db = getDb();

  const [empCounts, deptCount, pendingInvites, approvalCounts, recentActivity] = await Promise.all([
    db
      .select({ status: factoryEmployees.employmentStatus, total: count() })
      .from(factoryEmployees)
      .where(eq(factoryEmployees.organizationId, organizationId))
      .groupBy(factoryEmployees.employmentStatus),
    db
      .select({ total: count() })
      .from(factoryDepartments)
      .where(
        and(
          eq(factoryDepartments.organizationId, organizationId),
          eq(factoryDepartments.status, "active")
        )
      ),
    db
      .select({ total: count() })
      .from(invitations)
      .where(
        and(eq(invitations.organizationId, organizationId), eq(invitations.status, "pending"))
      ),
    db
      .select({ status: approvalRequests.status, total: count() })
      .from(approvalRequests)
      .where(eq(approvalRequests.organizationId, organizationId))
      .groupBy(approvalRequests.status),
    db
      .select({
        id: securityEvents.id,
        eventType: securityEvents.eventType,
        outcome: securityEvents.outcome,
        createdAt: securityEvents.createdAt,
      })
      .from(securityEvents)
      .where(eq(securityEvents.organizationId, organizationId))
      .orderBy(desc(securityEvents.createdAt))
      .limit(8),
  ]);

  return {
    configured: true,
    metrics: {
      activeEmployees: empCounts.find((r) => r.status === "active")?.total ?? 0,
      pendingInvitations: pendingInvites[0]?.total ?? 0,
      activeDepartments: deptCount[0]?.total ?? 0,
      pendingApprovals: approvalCounts.find((r) => r.status === "pending")?.total ?? 0,
      completedApprovals:
        (approvalCounts.find((r) => r.status === "approved")?.total ?? 0) +
        (approvalCounts.find((r) => r.status === "rejected")?.total ?? 0),
    },
    recentActivity,
  };
}

export async function listFactoryEmployees(
  organizationId: string,
  params?: { search?: string; page?: number; pageSize?: number }
) {
  if (!hasDb()) return { items: [], hasNextPage: false };
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params?.pageSize ?? 25));
  const db = getDb();

  const conditions = [eq(factoryEmployees.organizationId, organizationId)];
  if (params?.search) {
    const p = `%${params.search}%`;
    const cond = or(
      ilike(factoryEmployees.fullName, p),
      ilike(factoryEmployees.employeeCode, p),
      ilike(factoryEmployees.workEmail, p)
    );
    if (cond) conditions.push(cond);
  }

  const rows = await db
    .select({
      id: factoryEmployees.id,
      employeeCode: factoryEmployees.employeeCode,
      fullName: factoryEmployees.fullName,
      workEmail: factoryEmployees.workEmail,
      designation: factoryEmployees.designation,
      employmentStatus: factoryEmployees.employmentStatus,
      departmentId: factoryEmployees.departmentId,
    })
    .from(factoryEmployees)
    .where(and(...conditions))
    .orderBy(factoryEmployees.employeeCode)
    .limit(pageSize + 1)
    .offset((page - 1) * pageSize);

  return { items: rows.slice(0, pageSize), hasNextPage: rows.length > pageSize };
}

export async function getFactoryEmployeeDetail(organizationId: string, employeeId: string) {
  if (!hasDb()) return null;
  const db = getDb();
  const [emp] = await db
    .select()
    .from(factoryEmployees)
    .where(
      and(eq(factoryEmployees.organizationId, organizationId), eq(factoryEmployees.id, employeeId))
    )
    .limit(1);
  return emp ?? null;
}

export async function listFactoryDepartments(organizationId: string) {
  if (!hasDb()) return [];
  const db = getDb();
  return db
    .select()
    .from(factoryDepartments)
    .where(eq(factoryDepartments.organizationId, organizationId))
    .orderBy(factoryDepartments.code);
}

export async function createFactoryDepartment(
  input: z.infer<typeof factoryDepartmentCreateSchema>
) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_DEPARTMENTS_MANAGE);
  const db = getDb();

  const [created] = await db
    .insert(factoryDepartments)
    .values({
      organizationId: ctx.organizationId,
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      managerEmployeeId: input.managerEmployeeId || null,
      status: "active",
    })
    .returning({ id: factoryDepartments.id });

  await recordSecurityEvent({
    eventType: "factory.department.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: created.id,
    outcome: "success",
  });
  revalidatePath("/factory/departments");
  return created;
}

export async function updateFactoryDepartment(
  input: z.infer<typeof factoryDepartmentUpdateSchema>
) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_DEPARTMENTS_MANAGE);
  const db = getDb();

  if (input.status === "archived") {
    const activeEmps = await db
      .select({ id: factoryEmployees.id })
      .from(factoryEmployees)
      .where(
        and(
          eq(factoryEmployees.organizationId, ctx.organizationId),
          eq(factoryEmployees.departmentId, input.departmentId),
          ne(factoryEmployees.employmentStatus, "resigned"),
          ne(factoryEmployees.employmentStatus, "terminated")
        )
      )
      .limit(1);

    if (activeEmps.length > 0) {
      throw new ValidationError("Cannot archive department with assigned active employees.");
    }
  }

  await db
    .update(factoryDepartments)
    .set({
      name: input.name,
      description: input.description ?? null,
      managerEmployeeId: input.managerEmployeeId || null,
      status: input.status,
    })
    .where(
      and(
        eq(factoryDepartments.id, input.departmentId),
        eq(factoryDepartments.organizationId, ctx.organizationId)
      )
    );

  await recordSecurityEvent({
    eventType: "factory.department.updated",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: input.departmentId,
    outcome: "success",
  });
  revalidatePath("/factory/departments");
}

export async function updateFactoryEmployee(input: z.infer<typeof factoryEmployeeUpdateSchema>) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_UPDATE);
  const db = getDb();

  const managerId = input.reportingManagerId || null;
  if (managerId) {
    const orgEmployees = await db
      .select({
        id: factoryEmployees.id,
        reportingManagerId: factoryEmployees.reportingManagerId,
      })
      .from(factoryEmployees)
      .where(eq(factoryEmployees.organizationId, ctx.organizationId));

    const map = new Map(orgEmployees.map((e) => [e.id, e.reportingManagerId]));
    if (!map.has(managerId)) {
      throw new ValidationError("Reporting manager must belong to the same factory organization.");
    }
    if (wouldCreateReportingCycle(input.employeeId, managerId, map)) {
      throw new ValidationError("Reporting manager assignment would create a circular hierarchy.");
    }
  }

  await db
    .update(factoryEmployees)
    .set({
      fullName: input.fullName,
      designation: input.designation ?? null,
      departmentId: input.departmentId || null,
      reportingManagerId: managerId,
      contactNumber: input.contactNumber ?? null,
    })
    .where(
      and(
        eq(factoryEmployees.id, input.employeeId),
        eq(factoryEmployees.organizationId, ctx.organizationId)
      )
    );

  await recordSecurityEvent({
    eventType: "factory.employee.updated",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: input.employeeId,
    outcome: "success",
  });
  revalidatePath("/factory/employees");
}

export async function updateEmployeeStatus(input: z.infer<typeof factoryEmployeeStatusSchema>) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_SUSPEND);
  const db = getDb();

  await withTransaction(
    async (tx) => {
      const [target] = await tx
        .select({
          id: factoryEmployees.id,
          membershipId: factoryEmployees.membershipId,
        })
        .from(factoryEmployees)
        .where(
          and(
            eq(factoryEmployees.id, input.employeeId),
            eq(factoryEmployees.organizationId, ctx.organizationId)
          )
        )
        .limit(1);

      if (!target) throw new NotFoundError("Employee not found.");

      if (input.employmentStatus !== "active") {
        const owners = await tx
          .select({ employeeId: factoryEmployees.id })
          .from(factoryEmployees)
          .innerJoin(
            membershipRoles,
            eq(membershipRoles.membershipId, factoryEmployees.membershipId)
          )
          .innerJoin(roles, eq(membershipRoles.roleId, roles.id))
          .where(
            and(
              eq(factoryEmployees.organizationId, ctx.organizationId),
              eq(roles.code, ROLE_CODES.FACTORY_OWNER),
              eq(factoryEmployees.employmentStatus, "active")
            )
          );

        if (owners.length <= 1 && owners.some((o) => o.employeeId === input.employeeId)) {
          throw new ValidationError("Cannot suspend or offboard the final active Factory Owner.");
        }
      }

      await tx
        .update(factoryEmployees)
        .set({ employmentStatus: input.employmentStatus })
        .where(eq(factoryEmployees.id, input.employeeId));

      const membershipStatus =
        input.employmentStatus === "active" || input.employmentStatus === "on_leave"
          ? "active"
          : input.employmentStatus === "suspended"
            ? "suspended"
            : "removed";

      await tx
        .update(organizationMemberships)
        .set({ status: membershipStatus })
        .where(eq(organizationMemberships.id, target.membershipId));
    },
    { db }
  );

  await recordSecurityEvent({
    eventType: "factory.employee.status_updated",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: input.employeeId,
    outcome: "success",
    metadata: { employmentStatus: input.employmentStatus },
  });
  revalidatePath("/factory");
  revalidatePath("/factory/employees");
}

export async function listFactoryRoles() {
  if (!hasDb()) return [];
  const db = getDb();
  return db
    .select()
    .from(roles)
    .where(and(eq(roles.scope, "organization"), eq(roles.domain, "manufacturing_commerce")))
    .orderBy(roles.code);
}

export async function listFactoryApprovals(organizationId: string) {
  if (!hasDb()) return [];
  const db = getDb();
  return db
    .select()
    .from(approvalRequests)
    .where(eq(approvalRequests.organizationId, organizationId))
    .orderBy(desc(approvalRequests.submittedAt))
    .limit(50);
}

export async function getFactoryApprovalDetail(organizationId: string, approvalId: string) {
  if (!hasDb()) return null;
  const db = getDb();
  const [req] = await db
    .select()
    .from(approvalRequests)
    .where(
      and(eq(approvalRequests.organizationId, organizationId), eq(approvalRequests.id, approvalId))
    )
    .limit(1);
  if (!req) return null;

  const decisions = await db
    .select()
    .from(approvalDecisions)
    .where(eq(approvalDecisions.approvalRequestId, approvalId))
    .orderBy(desc(approvalDecisions.createdAt));

  return { request: req, decisions };
}

export async function submitApprovalRequest(input: z.infer<typeof approvalRequestSubmitSchema>) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_APPROVALS_READ);
  const db = getDb();

  const [created] = await db
    .insert(approvalRequests)
    .values({
      organizationId: ctx.organizationId,
      requestType: input.requestType,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      requesterEmployeeId: ctx.employeeId,
      summary: input.summary,
      status: "pending",
      version: 1,
    })
    .returning({ id: approvalRequests.id });

  await recordSecurityEvent({
    eventType: "factory.approval.submitted",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: created.id,
    outcome: "success",
  });
  revalidatePath("/factory/approvals");
  return created;
}

export async function decideApprovalRequest(input: z.infer<typeof approvalDecisionSchema>) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_APPROVALS_REVIEW);
  const db = getDb();

  await withTransaction(
    async (tx) => {
      const [req] = await tx
        .select()
        .from(approvalRequests)
        .where(
          and(
            eq(approvalRequests.id, input.approvalRequestId),
            eq(approvalRequests.organizationId, ctx.organizationId)
          )
        )
        .limit(1);

      if (!req) throw new NotFoundError("Approval request not found.");
      if (!isValidApprovalTransition(req.status, input.decision)) {
        throw new ValidationError(
          `Invalid approval transition from ${req.status} to ${input.decision}.`
        );
      }

      if (input.decision !== "cancelled" && req.requesterEmployeeId === ctx.employeeId) {
        const [policy] = await tx
          .select({ requireIndependentReview: approvalPolicies.requireIndependentReview })
          .from(approvalPolicies)
          .where(
            and(
              eq(approvalPolicies.organizationId, ctx.organizationId),
              eq(approvalPolicies.requestType, req.requestType),
              eq(approvalPolicies.isActive, true)
            )
          )
          .limit(1);

        if (policy?.requireIndependentReview ?? true) {
          throw new AuthorizationError("Independent review is required; self-approval is blocked.");
        }
      }

      const updated = await tx
        .update(approvalRequests)
        .set({
          status: input.decision,
          version: req.version + 1,
          decidedAt: new Date(),
          decidedByEmployeeId: ctx.employeeId,
          decisionReason: input.reason ?? null,
        })
        .where(
          and(eq(approvalRequests.id, req.id), eq(approvalRequests.version, input.expectedVersion))
        )
        .returning({ id: approvalRequests.id });

      if (updated.length === 0) {
        throw new ValidationError("Approval request was already updated concurrently.");
      }

      await tx.insert(approvalDecisions).values({
        approvalRequestId: req.id,
        actorEmployeeId: ctx.employeeId,
        decision: input.decision,
        reason: input.reason ?? null,
      });
    },
    { db }
  );

  await recordSecurityEvent({
    eventType: `factory.approval.${input.decision}`,
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: input.approvalRequestId,
    outcome: "success",
  });
  revalidatePath("/factory");
  revalidatePath("/factory/approvals");
}

export async function listFactoryActivity(organizationId: string) {
  if (!hasDb()) return [];
  const db = getDb();
  return db
    .select()
    .from(securityEvents)
    .where(eq(securityEvents.organizationId, organizationId))
    .orderBy(desc(securityEvents.createdAt))
    .limit(50);
}

export async function getFactorySettings(organizationId: string) {
  if (!hasDb()) return null;
  const db = getDb();
  const [profile] = await db
    .select()
    .from(factoryProfiles)
    .where(eq(factoryProfiles.organizationId, organizationId))
    .limit(1);
  return profile ?? null;
}

export async function updateFactorySettings(input: z.infer<typeof factorySettingsUpdateSchema>) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_SETTINGS_MANAGE);
  const db = getDb();

  await db
    .update(factoryProfiles)
    .set({
      factoryName: input.factoryName,
      legalBusinessName: input.legalBusinessName ?? null,
      contactEmail: input.contactEmail || null,
      contactPhone: input.contactPhone ?? null,
      address: input.address ?? null,
      gstin: input.gstin ?? null,
      employeeCodePrefix: input.employeeCodePrefix,
    })
    .where(eq(factoryProfiles.organizationId, ctx.organizationId));

  await recordSecurityEvent({
    eventType: "factory.settings.updated",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: ctx.organizationId,
    outcome: "success",
  });
  revalidatePath("/factory/settings");
}

export async function updateMyEmployeeProfile(
  input: z.infer<typeof factorySelfProfileUpdateSchema>
) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PORTAL_ACCESS);
  const db = getDb();

  await db
    .update(factoryEmployees)
    .set({ contactNumber: input.contactNumber ?? null })
    .where(eq(factoryEmployees.id, ctx.employeeId));
  revalidatePath("/factory/profile");
}
