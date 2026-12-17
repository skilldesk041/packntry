import { z } from "zod";
import { DEPARTMENT_STATUSES, EMPLOYMENT_STATUSES } from "@/server/db/schema";

export const factoryDepartmentCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(30)
    .regex(/^[A-Z0-9_-]+$/, "Department code must use uppercase letters, numbers, _ or -"),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(400).optional(),
  managerEmployeeId: z.string().uuid().optional().or(z.literal("")),
});

export const factoryDepartmentUpdateSchema = z.object({
  departmentId: z.string().uuid(),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(400).optional(),
  managerEmployeeId: z.string().uuid().optional().or(z.literal("")),
  status: z.enum(DEPARTMENT_STATUSES),
});

export const factoryEmployeeUpdateSchema = z.object({
  employeeId: z.string().uuid(),
  fullName: z.string().trim().min(2).max(120),
  designation: z.string().trim().max(100).optional(),
  departmentId: z.string().uuid().optional().or(z.literal("")),
  reportingManagerId: z.string().uuid().optional().or(z.literal("")),
  contactNumber: z.string().trim().max(30).optional(),
});

export const factoryEmployeeStatusSchema = z.object({
  employeeId: z.string().uuid(),
  employmentStatus: z.enum(EMPLOYMENT_STATUSES),
  reason: z.string().trim().max(300).optional(),
});

export const factorySelfProfileUpdateSchema = z.object({
  contactNumber: z.string().trim().max(30).optional(),
});

export const ALLOWED_APPROVAL_REQUEST_TYPES = [
  "department_change",
  "employee_status_change",
  "settings_change",
  "general_operational",
] as const;

export const approvalRequestSubmitSchema = z.object({
  requestType: z.enum(ALLOWED_APPROVAL_REQUEST_TYPES),
  entityType: z.string().trim().min(2).max(60),
  entityId: z.string().uuid().optional(),
  summary: z.string().trim().min(5).max(500),
});

export const approvalDecisionSchema = z.object({
  approvalRequestId: z.string().uuid(),
  decision: z.enum(["approved", "rejected", "cancelled"]),
  reason: z.string().trim().max(500).optional(),
  expectedVersion: z.coerce.number().int().min(1),
});

export const ALLOWED_APPROVAL_TRANSITIONS: Record<string, readonly string[]> = {
  draft: ["pending", "cancelled"],
  pending: ["approved", "rejected", "cancelled"],
  approved: [],
  rejected: [],
  cancelled: [],
};

export function isValidApprovalTransition(fromStatus: string, toStatus: string): boolean {
  if (fromStatus === toStatus) return false;
  return ALLOWED_APPROVAL_TRANSITIONS[fromStatus]?.includes(toStatus) ?? false;
}

/**
 * Pure cycle-detection helper for employee reporting hierarchies.
 * `managerMap` maps employeeId -> reportingManagerId | null.
 */
export function wouldCreateReportingCycle(
  employeeId: string,
  proposedManagerId: string | null,
  managerMap: ReadonlyMap<string, string | null>
): boolean {
  if (!proposedManagerId) return false;
  if (proposedManagerId === employeeId) return true;

  const visited = new Set<string>([employeeId]);
  let cursor: string | null | undefined = proposedManagerId;
  while (cursor) {
    if (visited.has(cursor)) return true;
    visited.add(cursor);
    cursor = managerMap.get(cursor) ?? null;
  }
  return false;
}

export const factorySettingsUpdateSchema = z.object({
  factoryName: z.string().trim().min(2).max(160),
  legalBusinessName: z.string().trim().max(200).optional(),
  contactEmail: z.string().trim().email().optional().or(z.literal("")),
  contactPhone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(400).optional(),
  gstin: z.string().trim().max(20).optional(),
  employeeCodePrefix: z
    .string()
    .trim()
    .min(2)
    .max(10)
    .regex(/^[A-Z0-9]+$/, "Prefix must use uppercase letters and numbers"),
});
