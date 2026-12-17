import { describe, expect, it } from "vitest";
import {
  calculatePricingPreview,
  calculateTaxBreakdown,
  convertToBaseQuantity,
  sanitizeCsvCell,
} from "@/modules/manufacturing/product-math";
import { PERMISSION_CODES, ROLE_CODES, ROLE_PERMISSION_MATRIX } from "@/server/auth/constants";
import { productCreateSchema, wouldCreateCategoryCycle } from "@/validations/product";

describe("Phase 08 Product Master Math, Validation & Security", () => {
  it("converts packaging quantities to base units using exact decimal arithmetic", () => {
    // 1 carton = 2000 pieces, 3.5 cartons = 7000 pieces
    expect(
      convertToBaseQuantity({
        quantity: "3.5",
        conversionFactor: "2000",
        allowFractional: false,
      })
    ).toBe("7000");

    // Indivisible item rejects fractional result
    expect(() =>
      convertToBaseQuantity({
        quantity: "1.25",
        conversionFactor: "10",
        allowFractional: false,
      })
    ).toThrow();

    // Measurable weight item preserves decimals
    expect(
      convertToBaseQuantity({
        quantity: "2.35",
        conversionFactor: "1000",
        allowFractional: true,
        decimalPlaces: 2,
      })
    ).toBe("2350.00");
  });

  it("calculates gross profit, margin, and markup safely including zero cases", () => {
    const preview = calculatePricingPreview({
      sellingPrice: "120.00",
      referenceCost: "80.00",
    });
    expect(preview.grossProfitPerUnit).toBe("40.00");
    expect(preview.grossMarginPercent).toBe("33.33");
    expect(preview.markupPercent).toBe("50.00");

    const zeroCost = calculatePricingPreview({ sellingPrice: "100.00", referenceCost: "0.00" });
    expect(zeroCost.markupPercent).toBeNull();
    expect(zeroCost.grossMarginPercent).toBe("100.00");
  });

  it("calculates GST tax-exclusive and tax-inclusive breakdowns accurately", () => {
    const excl = calculateTaxBreakdown({
      unitPrice: "100.00",
      quantity: "2",
      taxRatePercent: "18",
      taxInclusive: false,
    });
    expect(excl).toEqual({
      taxableValue: "200.00",
      taxAmount: "36.00",
      totalAmount: "236.00",
    });

    const incl = calculateTaxBreakdown({
      unitPrice: "118.00",
      quantity: "1",
      taxRatePercent: "18",
      taxInclusive: true,
    });
    expect(incl).toEqual({
      taxableValue: "100.00",
      taxAmount: "18.00",
      totalAmount: "118.00",
    });
  });

  it("prevents services from enabling physical inventory tracking and prevents category cycles", () => {
    const badService = productCreateSchema.safeParse({
      productCode: "SRV_01",
      name: "Design Service",
      productType: "service",
      baseUnitId: "00000000-0000-4000-8000-000000000001",
      inventoryTracked: true,
    });
    expect(badService.success).toBe(false);

    const parentMap = new Map<string, string | null>([
      ["cat-1", null],
      ["cat-2", "cat-1"],
    ]);
    expect(wouldCreateCategoryCycle("cat-1", "cat-2", parentMap)).toBe(true);
    expect(wouldCreateCategoryCycle("cat-2", "cat-1", parentMap)).toBe(false);
  });

  it("neutralizes CSV formula injection and restricts confidential cost permission", () => {
    expect(sanitizeCsvCell("=CMD|'/C calc'!A0")).toBe("'=CMD|'/C calc'!A0");
    expect(sanitizeCsvCell("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(sanitizeCsvCell("Normal Product")).toBe("Normal Product");

    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_EMPLOYEE]).not.toContain(
      PERMISSION_CODES.FACTORY_PRODUCTS_COST_READ
    );
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_OWNER]).toContain(
      PERMISSION_CODES.FACTORY_PRODUCTS_COST_READ
    );
  });
});
