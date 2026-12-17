import { describe, expect, it } from "vitest";
import {
  calculateCustomerPricingPreview,
  isFollowUpOverdue,
  isValidLeadStageTransition,
  validateGstinFormat,
  validateIndianPinCode,
} from "@/modules/manufacturing/crm-math";
import { PERMISSION_CODES, ROLE_CODES, ROLE_PERMISSION_MATRIX } from "@/server/auth/constants";

describe("Phase 09 Customer & CRM Management Unit Controls", () => {
  it("validates GSTIN format and mod-36 checksum without claiming gov verification", () => {
    // Valid checksum GSTIN: 27AAPFU0939F1ZV
    const valid = validateGstinFormat("27aapfu0939f1zv");
    expect(valid.validFormat).toBe(true);
    expect(valid.checksumValid).toBe(true);
    expect(valid.stateCode).toBe("27");

    const badChecksum = validateGstinFormat("27AAPFU0939F1Z1");
    expect(badChecksum.validFormat).toBe(true);
    expect(badChecksum.checksumValid).toBe(false);

    const badFormat = validateGstinFormat("INVALID123");
    expect(badFormat.validFormat).toBe(false);
  });

  it("validates 6-digit Indian PIN codes", () => {
    expect(validateIndianPinCode("380015")).toBe(true);
    expect(validateIndianPinCode("080015")).toBe(false);
    expect(validateIndianPinCode("12345")).toBe(false);
  });

  it("computes overdue follow-ups dynamically from scheduledAt and status", () => {
    const past = new Date("2026-01-01T10:00:00Z");
    const future = new Date("2027-01-01T10:00:00Z");
    const now = new Date("2026-06-01T10:00:00Z");

    expect(isFollowUpOverdue("pending", past, now)).toBe(true);
    expect(isFollowUpOverdue("in_progress", past, now)).toBe(true);
    expect(isFollowUpOverdue("completed", past, now)).toBe(false);
    expect(isFollowUpOverdue("pending", future, now)).toBe(false);
  });

  it("enforces lead stage transition rules and lostReason requirement", () => {
    expect(isValidLeadStageTransition("new", "lost", "")).toEqual({
      allowed: false,
      error: "A lost reason (at least 3 characters) is required.",
    });
    expect(isValidLeadStageTransition("new", "lost", "Price mismatch")).toEqual({ allowed: true });
    expect(isValidLeadStageTransition("converted", "qualified")).toEqual({
      allowed: false,
      error: "Converted leads cannot move back to an open pipeline stage.",
    });
  });

  it("applies deterministic customer pricing precedence with exact BigInt math", () => {
    const now = new Date("2026-06-01T00:00:00Z");
    const result = calculateCustomerPricingPreview({
      quantity: "10",
      baseSellingPriceInr: "100.00",
      gstRatePercent: "18.00",
      variantId: "var-1",
      pricingDate: now,
      agreements: [
        {
          id: "agr-prod",
          variantId: null,
          pricingMode: "fixed_price",
          unitPriceInr: "90.0000",
          discountValue: null,
          minQuantity: "1",
          effectiveFrom: new Date("2026-01-01T00:00:00Z"),
          effectiveTo: null,
          isActive: true,
        },
        {
          id: "agr-var",
          variantId: "var-1",
          pricingMode: "fixed_price",
          unitPriceInr: "85.0000",
          discountValue: null,
          minQuantity: "5",
          effectiveFrom: new Date("2026-01-01T00:00:00Z"),
          effectiveTo: null,
          isActive: true,
        },
      ],
    });

    expect(result.appliedRuleSource).toBe("customer_variant_agreement");
    expect(result.effectiveUnitPriceInr).toBe("85.00");
    expect(result.taxableAmountInr).toBe("850.00");
    expect(result.taxAmountInr).toBe("153.00");
    expect(result.estimatedTotalInr).toBe("1003.00");
  });

  it("restricts credit approval, pricing approval, and customer export from factory_employee", () => {
    const empPerms = ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_EMPLOYEE];
    expect(empPerms).toContain(PERMISSION_CODES.FACTORY_CUSTOMERS_READ);
    expect(empPerms).toContain(PERMISSION_CODES.FACTORY_CRM_LEADS_READ);
    expect(empPerms).not.toContain(PERMISSION_CODES.FACTORY_CRM_CREDIT_APPROVE);
    expect(empPerms).not.toContain(PERMISSION_CODES.FACTORY_CRM_PRICING_APPROVE);
    expect(empPerms).not.toContain(PERMISSION_CODES.FACTORY_CUSTOMERS_EXPORT);
  });
});
