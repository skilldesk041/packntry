import { describe, expect, it } from "vitest";
import { PORTAL_NAVIGATION } from "@/config/navigation";
import { PERMISSION_CODES, ROLE_CODES, ROLE_PERMISSION_MATRIX } from "@/server/auth/constants";
import {
  approvalDecisionSchema,
  factoryDepartmentCreateSchema,
  isValidApprovalTransition,
  wouldCreateReportingCycle,
} from "@/validations/factory";

describe("Phase 07 Factory Portal Validation, Hierarchy & Permissions", () => {
  it("prevents circular reporting hierarchies and self-reporting", () => {
    const map = new Map<string, string | null>([
      ["emp-1", null],
      ["emp-2", "emp-1"],
      ["emp-3", "emp-2"],
    ]);

    expect(wouldCreateReportingCycle("emp-1", "emp-1", map)).toBe(true);
    expect(wouldCreateReportingCycle("emp-1", "emp-3", map)).toBe(true);
    expect(wouldCreateReportingCycle("emp-3", "emp-1", map)).toBe(false);
    expect(wouldCreateReportingCycle("emp-3", null, map)).toBe(false);
  });

  it("enforces valid approval lifecycle transitions", () => {
    expect(isValidApprovalTransition("pending", "approved")).toBe(true);
    expect(isValidApprovalTransition("pending", "rejected")).toBe(true);
    expect(isValidApprovalTransition("approved", "rejected")).toBe(false);
    expect(isValidApprovalTransition("rejected", "approved")).toBe(false);
    expect(isValidApprovalTransition("pending", "pending")).toBe(false);
  });

  it("validates department codes and approval decision payloads", () => {
    expect(
      factoryDepartmentCreateSchema.safeParse({ code: "PROD_01", name: "Production" }).success
    ).toBe(true);
    expect(
      factoryDepartmentCreateSchema.safeParse({ code: "bad code", name: "Production" }).success
    ).toBe(false);

    expect(
      approvalDecisionSchema.safeParse({
        approvalRequestId: "00000000-0000-4000-8000-000000000001",
        decision: "approved",
        expectedVersion: 1,
      }).success
    ).toBe(true);
  });

  it("prevents factory roles from receiving platform administration permissions", () => {
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_OWNER]).not.toContain(
      PERMISSION_CODES.PLATFORM_ROLES_MANAGE
    );
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_EMPLOYEE]).not.toContain(
      PERMISSION_CODES.FACTORY_EMPLOYEES_SUSPEND
    );
  });

  it("registers active factory navigation routes without future dead links", () => {
    const hrefs = PORTAL_NAVIGATION.factory.flatMap((g) => g.items.map((i) => i.href));
    expect(hrefs).toEqual([
      "/factory",
      "/factory/employees",
      "/factory/departments",
      "/factory/roles",
      "/factory/approvals",
      "/factory/products",
      "/factory/customers",
      "/factory/crm",
      "/factory/purchase",
      "/factory/inventory",
      "/factory/manufacturing",
      "/factory/warehouse",
      "/factory/logistics",
      "/factory/accounts",
      "/factory/activity",
      "/factory/settings",
      "/factory/profile",
    ]);
  });
});
