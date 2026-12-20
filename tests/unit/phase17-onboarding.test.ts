import { describe, expect, it } from "vitest";
import {
  computePackagingUnits,
  computeReadinessSummary,
  containsSpreadsheetFormula,
  generateCsvTemplate,
  parseSafeCsv,
  validateImportRows,
} from "@/modules/manufacturing/onboarding-math";
import { BULK_IMPORT_TYPES } from "@/server/db/schema/manufacturing/operations";
import {
  assignShiftSchema,
  bulkImportRequestSchema,
  postOpeningFinanceSchema,
  postOpeningInventorySchema,
  recordAttendanceSchema,
} from "@/validations/onboarding";

describe("Phase 17 — Factory Setup, Bulk Import, Packaging & Operational Readiness", () => {
  it("Scenario D & E: parses 100 synthetic product CSV rows and rejects invalid rows/formulas", () => {
    const header = "sku,name,productType,baseUnit,retailPrice,wholesalePrice,moq";
    const lines = [header];
    for (let i = 1; i <= 100; i += 1) {
      lines.push(
        `SKU-${i.toString().padStart(3, "0")},Paper Cup ${i},finished_good,piece,2.50,1.90,500`
      );
    }
    const parsed = parseSafeCsv(lines.join("\n"));
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.rows).toHaveLength(100);

    const validated = validateImportRows("products", parsed.rows);
    expect(validated.validRows).toHaveLength(100);
    expect(validated.errors).toHaveLength(0);

    // Reject formula injection & missing required fields & duplicates
    const badCsv = [
      header,
      "SKU-001,=cmd|' /C calc'!A0,finished_good,piece,2.50,1.90,500",
      "SKU-001,,finished_good,piece,2.50,1.90,500",
    ].join("\n");
    const badParsed = parseSafeCsv(badCsv);
    expect(containsSpreadsheetFormula("=SUM(A1:A2)")).toBe(true);
    expect(badParsed.errors.length).toBeGreaterThan(0);

    const badValidated = validateImportRows("products", badParsed.rows);
    expect(badValidated.validRows).toHaveLength(0);
    expect(badValidated.duplicateCount).toBe(1);
    expect(badValidated.errors.length).toBeGreaterThanOrEqual(2);
  });

  it("generates downloadable CSV templates for all 11 import types", () => {
    expect(BULK_IMPORT_TYPES).toHaveLength(11);
    for (const type of BULK_IMPORT_TYPES) {
      const tpl = generateCsvTemplate(type);
      const parsed = parseSafeCsv(tpl);
      expect(parsed.headers.length).toBeGreaterThan(0);
      expect(parsed.rows).toHaveLength(1);
    }
  });

  it("Scenario G: computes 50 pieces/packet * 20 packets/carton = 1,000 pieces/carton without rounding errors", () => {
    const res = computePackagingUnits({
      piecesPerPacket: 50,
      packetsPerCarton: 20,
      cartonsOrdered: 3,
      pricePerPiecePaise: 195,
    });
    expect(res.piecesPerCarton).toBe(1000);
    expect(res.totalPackets).toBe(60);
    expect(res.totalPieces).toBe(3000);
    expect(res.totalAmountInr).toBe("5850.00");
  });

  it("Scenario Q: computes operational readiness strictly from verified DB counts", () => {
    const incomplete = computeReadinessSummary([
      { key: "factory", label: "Factory", required: true, completed: true, count: 1, href: "/a" },
      { key: "tax", label: "Tax", required: true, completed: false, count: 0, href: "/b" },
      { key: "cms", label: "CMS", required: false, completed: false, count: 0, href: "/c" },
    ]);
    expect(incomplete.operationallyReady).toBe(false);
    expect(incomplete.pendingRequired).toHaveLength(1);
    expect(incomplete.completionPercent).toBe(33);

    const ready = computeReadinessSummary([
      { key: "factory", label: "Factory", required: true, completed: true, count: 1, href: "/a" },
      { key: "tax", label: "Tax", required: true, completed: true, count: 1, href: "/b" },
    ]);
    expect(ready.operationallyReady).toBe(true);
    expect(ready.completionPercent).toBe(100);
  });

  it("Scenario C, F, H, I: validates attendance, shift assignment, import & opening balance schemas", () => {
    expect(
      assignShiftSchema.safeParse({
        employeeId: "00000000-0000-4000-8000-000000000001",
        shiftId: "00000000-0000-4000-8000-000000000002",
        effectiveFrom: "2026-12-20",
      }).success
    ).toBe(true);

    expect(
      recordAttendanceSchema.safeParse({
        employeeId: "00000000-0000-4000-8000-000000000001",
        attendanceDate: "2026-12-20",
        status: "present",
        overtimeMinutes: 60,
      }).success
    ).toBe(true);

    expect(
      bulkImportRequestSchema.safeParse({
        importType: "products",
        fileName: "products.csv",
        csvContent: "sku,name\nA,B",
        dryRun: true,
        idempotencyKey: "imp-retry-1",
      }).success
    ).toBe(true);

    expect(
      postOpeningInventorySchema.safeParse({
        effectiveDate: "2026-12-20",
        idempotencyKey: "open-inv-1",
        lines: [
          {
            inventoryItemId: "00000000-0000-4000-8000-000000000001",
            warehouseId: "00000000-0000-4000-8000-000000000002",
            quantity: "500.0000",
            unitCost: "12.50",
          },
        ],
      }).success
    ).toBe(true);

    expect(
      postOpeningFinanceSchema.safeParse({
        effectiveDate: "2026-12-20",
        idempotencyKey: "open-fin-1",
        lines: [
          {
            accountId: "00000000-0000-4000-8000-000000000001",
            debitAmount: "1000.00",
            creditAmount: "0.00",
          },
          {
            accountId: "00000000-0000-4000-8000-000000000002",
            debitAmount: "0.00",
            creditAmount: "1000.00",
          },
        ],
      }).success
    ).toBe(true);
  });
});
