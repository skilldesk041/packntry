import { describe, expect, it } from "vitest";
import {
  buildPoNumber,
  buildSequenceCode,
  computeNormalizedBaseUnitCost,
  computePoLineAmounts,
  computePoTotals,
  evaluateThreeWayMatch,
  getIndianFiscalYearLabel,
  isPoDeliveryOverdue,
  validateGstin,
} from "@/modules/manufacturing/purchase-math";
import { PERMISSION_CODES, ROLE_CODES, ROLE_PERMISSION_MATRIX } from "@/server/auth/constants";

describe("Phase 10 — Purchase & Supplier Management Math & RBAC", () => {
  it("computes exact BigInt PO line totals with discount and GST", () => {
    const line = computePoLineAmounts({
      quantity: "25.5000",
      unitPrice: "120.0000",
      discountPercent: "5",
      taxRatePercent: "18",
    });

    // 25.5 * 120 = 3060.00; 5% disc = 153.00; taxable = 2907.00; 18% GST = 523.26; total = 3430.26
    expect(line.lineSubtotal).toBe("3060.00");
    expect(line.lineDiscountAmount).toBe("153.00");
    expect(line.lineTaxAmount).toBe("523.26");
    expect(line.lineTotal).toBe("3430.26");

    const totals = computePoTotals([line], "250.00", "50.00");
    expect(totals.subtotalAmount).toBe("3060.00");
    expect(totals.discountTotal).toBe("153.00");
    expect(totals.taxTotal).toBe("523.26");
    expect(totals.grandTotal).toBe("3730.26");
  });

  it("normalizes supplier quotation unit price to base unit cost", () => {
    // 1 Box = 1000 units, price = 2500.00, 10% discount => 2250 / 1000 = 2.2500 per base unit
    const normalized = computeNormalizedBaseUnitCost({
      unitPrice: "2500.0000",
      discountPercent: "10",
      conversionToBase: "1000.000000",
    });
    expect(normalized).toBe("2.2500");
  });

  it("evaluates three-way matching accurately and flags over-billing or price variance", () => {
    const matched = evaluateThreeWayMatch({
      orderedQty: "100",
      receivedAcceptedQty: "100",
      returnedQty: "0",
      alreadyBilledQty: "0",
      invoiceBilledQty: "100",
      poUnitPrice: "50.0000",
      invoiceUnitPrice: "50.0000",
      poLineTaxAmount: "900.00",
      invoiceLineTaxAmount: "900.00",
    });
    expect(matched.matchStatus).toBe("matched");
    expect(matched.reasons).toHaveLength(0);

    const overBilled = evaluateThreeWayMatch({
      orderedQty: "100",
      receivedAcceptedQty: "80",
      returnedQty: "10",
      alreadyBilledQty: "0",
      invoiceBilledQty: "75",
      poUnitPrice: "50.0000",
      invoiceUnitPrice: "50.0000",
      poLineTaxAmount: "900.00",
      invoiceLineTaxAmount: "675.00",
    });
    expect(overBilled.matchStatus).toBe("over_billed");

    const priceMismatch = evaluateThreeWayMatch({
      orderedQty: "100",
      receivedAcceptedQty: "100",
      returnedQty: "0",
      alreadyBilledQty: "0",
      invoiceBilledQty: "100",
      poUnitPrice: "50.0000",
      invoiceUnitPrice: "55.0000",
      poLineTaxAmount: "900.00",
      invoiceLineTaxAmount: "900.00",
    });
    expect(priceMismatch.matchStatus).toBe("price_mismatch");
  });

  it("formats Indian fiscal year PO numbers, sequence codes, and overdue delivery flags", () => {
    expect(getIndianFiscalYearLabel(new Date("2026-04-15T00:00:00Z"))).toBe("2026-27");
    expect(getIndianFiscalYearLabel(new Date("2026-02-15T00:00:00Z"))).toBe("2025-26");
    expect(buildPoNumber(42, new Date("2026-04-15T00:00:00Z"))).toBe("PO-2026-27-000042");
    expect(buildSequenceCode("SUP", 7)).toBe("SUP-000007");
    expect(isPoDeliveryOverdue("2026-01-01", "approved", new Date("2026-05-01T00:00:00Z"))).toBe(
      true
    );
    expect(
      isPoDeliveryOverdue("2026-01-01", "fully_received", new Date("2026-05-01T00:00:00Z"))
    ).toBe(false);
  });

  it("enforces GSTIN validation and restricts sensitive purchase approvals from factory_employee", () => {
    expect(validateGstin("INVALID123").valid).toBe(false);
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_EMPLOYEE]).not.toContain(
      PERMISSION_CODES.FACTORY_PURCHASE_ORDERS_APPROVE
    );
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_EMPLOYEE]).not.toContain(
      PERMISSION_CODES.FACTORY_PURCHASE_SUPPLIERS_APPROVE
    );
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_OWNER]).toContain(
      PERMISSION_CODES.FACTORY_PURCHASE_ORDERS_APPROVE
    );
  });
});
