import { describe, expect, it } from "vitest";
import {
  computeBomRequiredQuantity,
  computeMaterialShortage,
  computeUnitProductionCost,
  detectBomCycle,
  isMachineScheduleOverlapping,
  isMaterialReconciled,
  isQualityInspectionReconciled,
  isValidMoTransition,
} from "@/modules/manufacturing/production-math";
import { PERMISSION_CODES, ROLE_PERMISSION_MATRIX } from "@/server/auth/constants";
import {
  createBomSchema,
  createManufacturingOrderSchema,
  createQualityInspectionSchema,
  receiveFinishedGoodsSchema,
} from "@/validations/production";

describe("Phase 12 — Manufacturing & Production Unit Suite", () => {
  it("Scenario A: computes BOM material requirement with unit conversion and process loss", () => {
    const baseReq = computeBomRequiredQuantity({
      plannedOutputQty: "10000",
      bomOutputQty: "100",
      quantityPerOutput: "0.500",
      conversionToBase: "1",
      processLossPercent: "0",
    });
    expect(baseReq).toBe("50.0000");

    const withLoss = computeBomRequiredQuantity({
      plannedOutputQty: "10000",
      bomOutputQty: "100",
      quantityPerOutput: "0.500",
      conversionToBase: "1",
      processLossPercent: "4",
    });
    expect(withLoss).toBe("52.0000");
  });

  it("Scenario B: computes raw material shortage accurately", () => {
    expect(computeMaterialShortage("50.0000", "35.2500")).toBe("14.7500");
    expect(computeMaterialShortage("50.0000", "50.0000")).toBe("0.0000");
    expect(computeMaterialShortage("50.0000", "75.0000")).toBe("0.0000");
  });

  it("Prevents circular dependencies in multi-level BOM structures", () => {
    const cyclic = new Map<string, string[]>([
      ["prod-a", ["prod-b"]],
      ["prod-b", ["prod-c"]],
      ["prod-c", ["prod-a"]],
    ]);
    expect(detectBomCycle("prod-a", cyclic)).toBe(true);

    const acyclic = new Map<string, string[]>([
      ["prod-a", ["prod-b", "prod-c"]],
      ["prod-b", ["prod-d"]],
    ]);
    expect(detectBomCycle("prod-a", acyclic)).toBe(false);
  });

  it("Scenario D: enforces raw material reconciliation (issued === consumed + wasted + returned)", () => {
    expect(
      isMaterialReconciled({
        issued: "100.0000",
        consumed: "92.5000",
        wasted: "2.5000",
        returned: "5.0000",
      })
    ).toBe(true);

    expect(
      isMaterialReconciled({
        issued: "100.0000",
        consumed: "92.5000",
        wasted: "2.5000",
        returned: "4.0000",
      })
    ).toBe(false);
  });

  it("Scenario E: enforces quality inspection reconciliation (accepted + rejected + rework === inspected)", () => {
    expect(
      isQualityInspectionReconciled({
        inspected: "1000",
        accepted: "960",
        rejected: "15",
        rework: "25",
      })
    ).toBe(true);

    expect(
      isQualityInspectionReconciled({
        inspected: "1000",
        accepted: "960",
        rejected: "15",
        rework: "10",
      })
    ).toBe(false);
  });

  it("Scenario G: computes actual unit production cost and cost variance", () => {
    const result = computeUnitProductionCost({
      totalAllocableCost: "4850.00",
      acceptedOutputQty: "970",
      estimatedTotalCost: "4500.00",
    });
    expect(result.unitCost).toBe("5.0000");
    expect(result.costVariance).toBe("350.00");
  });

  it("Scenario K: detects overlapping machine schedules accurately", () => {
    expect(
      isMachineScheduleOverlapping("2026-12-20", "2026-12-22", "2026-12-21", "2026-12-24")
    ).toBe(true);
    expect(
      isMachineScheduleOverlapping("2026-12-20", "2026-12-22", "2026-12-23", "2026-12-25")
    ).toBe(false);
  });

  it("Scenario H & MO Lifecycle: enforces valid Manufacturing Order status transitions", () => {
    expect(isValidMoTransition("draft", "approved")).toBe(true);
    expect(isValidMoTransition("approved", "material_reserved")).toBe(true);
    expect(isValidMoTransition("material_reserved", "in_progress")).toBe(true);
    expect(isValidMoTransition("in_progress", "production_completed")).toBe(true);
    expect(isValidMoTransition("quality_inspection", "finished_goods_received")).toBe(true);
    expect(isValidMoTransition("cancelled", "in_progress")).toBe(false);
    expect(isValidMoTransition("closed", "draft")).toBe(false);
  });

  it("Validates Phase 12 Zod input contracts", () => {
    const uuid = "11111111-1111-4111-8111-111111111111";
    const parsedBom = createBomSchema.safeParse({
      bomCode: "BOM-1",
      bomName: "Paper Cup 250ml",
      productId: uuid,
      outputQuantity: "100",
      outputUnitId: uuid,
      effectiveDate: "2026-12-20",
      components: [
        {
          componentProductId: uuid,
          componentType: "raw_material",
          quantityPerOutput: "1.5",
          unitId: uuid,
        },
      ],
    });
    expect(parsedBom.success).toBe(true);

    const parsedMo = createManufacturingOrderSchema.safeParse({
      productId: uuid,
      bomId: uuid,
      plannedQuantity: "500",
      plannedStartDate: "2026-12-20",
      expectedCompletionDate: "2026-12-21",
    });
    expect(parsedMo.success).toBe(true);

    const parsedQc = createQualityInspectionSchema.safeParse({
      manufacturingOrderId: uuid,
      productionBatchId: uuid,
      inspectedQuantity: "100",
      acceptedQuantity: "95",
      rejectedQuantity: "5",
      reworkQuantity: "0",
      decision: "passed",
    });
    expect(parsedQc.success).toBe(true);

    const parsedFg = receiveFinishedGoodsSchema.safeParse({
      manufacturingOrderId: uuid,
      productionBatchId: uuid,
      qualityInspectionId: uuid,
      warehouseId: uuid,
      idempotencyKey: "fg-key-1234",
    });
    expect(parsedFg.success).toBe(true);
  });

  it("Verifies Phase 12 manufacturing RBAC permissions in ROLE_PERMISSION_MATRIX", () => {
    const ownerPerms = ROLE_PERMISSION_MATRIX.factory_owner;
    const managerPerms = ROLE_PERMISSION_MATRIX.factory_manager;
    const employeePerms = ROLE_PERMISSION_MATRIX.factory_employee;

    expect(ownerPerms).toContain(PERMISSION_CODES.FACTORY_MANUFACTURING_BOM_MANAGE);
    expect(ownerPerms).toContain(PERMISSION_CODES.FACTORY_MANUFACTURING_ORDERS_APPROVE);
    expect(ownerPerms).toContain(PERMISSION_CODES.FACTORY_MANUFACTURING_FG_RECEIVE);
    expect(managerPerms).toContain(PERMISSION_CODES.FACTORY_MANUFACTURING_QUALITY_APPROVE);
    expect(employeePerms).toContain(PERMISSION_CODES.FACTORY_MANUFACTURING_VIEW);
    expect(employeePerms).not.toContain(PERMISSION_CODES.FACTORY_MANUFACTURING_SETTINGS_MANAGE);
  });
});
