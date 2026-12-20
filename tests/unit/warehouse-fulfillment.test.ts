import { describe, expect, it } from "vitest";
import {
  canPackQuantity,
  canPickQuantity,
  computeAllocationResult,
  deriveOrderFulfillmentProgress,
  isFulfillmentTransitionValid,
  reconcileInboundLine,
  reconcileReturnInspection,
  validateBarcodeScan,
} from "@/modules/manufacturing/warehouse-math";
import { PERMISSION_CODES, ROLE_PERMISSION_MATRIX } from "@/server/auth/constants";
import {
  createFulfillmentOrderSchema,
  createHierarchicalLocationSchema,
  createInboundReceiptSchema,
  dispatchHandoverSchema,
  inspectReturnSchema,
} from "@/validations/warehouse";

describe("Phase 13 — Warehouse & Order Fulfillment Unit Suite (Scenarios A-S)", () => {
  it("Scenario A: reconciles inbound receipt quantities accurately", () => {
    expect(
      reconcileInboundLine({
        received: "1000",
        accepted: "980",
        rejected: "10",
        damaged: "10",
      })
    ).toBe(true);
    expect(
      reconcileInboundLine({
        received: "1000",
        accepted: "980",
        rejected: "5",
        damaged: "0",
      })
    ).toBe(false);
  });

  it("Scenario C & D: allocates stock without double-reserving and handles partial shortages", () => {
    const full = computeAllocationResult({
      requestedQty: "100",
      availableQty: "150",
      alreadyReservedQty: "0",
      allowPartial: true,
    });
    expect(full.allocatedQty).toBe("100.0000");
    expect(full.newReservationDelta).toBe("100.0000");
    expect(full.status).toBe("allocated");

    const preReserved = computeAllocationResult({
      requestedQty: "100",
      availableQty: "50",
      alreadyReservedQty: "100",
      allowPartial: true,
    });
    expect(preReserved.allocatedQty).toBe("100.0000");
    expect(preReserved.newReservationDelta).toBe("0.0000");

    const partial = computeAllocationResult({
      requestedQty: "500",
      availableQty: "300",
      allowPartial: true,
    });
    expect(partial.allocatedQty).toBe("300.0000");
    expect(partial.shortageQty).toBe("200.0000");
    expect(partial.status).toBe("partial_fulfillment");
  });

  it("Scenario E, F & P: enforces picking cap, concurrency safety, and barcode SKU match", () => {
    expect(validateBarcodeScan("SKU-CUP-250", "sku-cup-250")).toBe(true);
    expect(validateBarcodeScan("SKU-PLATE-9", "SKU-CUP-250")).toBe(false);

    expect(
      canPickQuantity({
        requiredQty: "100",
        alreadyPickedQty: "40",
        pickQty: "60",
      })
    ).toBe(true);

    // Concurrent/excess pick rejected
    expect(
      canPickQuantity({
        requiredQty: "100",
        alreadyPickedQty: "100",
        pickQty: "10",
      })
    ).toBe(false);
  });

  it("Scenario G: enforces packed quantities never exceed verified picked quantities", () => {
    expect(
      canPackQuantity({
        pickedQty: "100",
        alreadyPackedQty: "75",
        packQty: "25",
      })
    ).toBe(true);
    expect(
      canPackQuantity({
        pickedQty: "100",
        alreadyPackedQty: "75",
        packQty: "30",
      })
    ).toBe(false);
  });

  it("Scenario I, J, K & O: enforces fulfillment lifecycle transitions", () => {
    expect(isFulfillmentTransitionValid("packed", "verification_pending")).toBe(true);
    expect(isFulfillmentTransitionValid("verification_pending", "dispatch_ready")).toBe(true);
    expect(isFulfillmentTransitionValid("verification_pending", "packing_discrepancy")).toBe(true);
    expect(isFulfillmentTransitionValid("dispatch_ready", "handed_over")).toBe(true);
    expect(isFulfillmentTransitionValid("picked", "cancelled")).toBe(true);
    expect(isFulfillmentTransitionValid("handed_over", "cancelled")).toBe(false);
  });

  it("Scenario L: derives order-level partial fulfillment progress accurately", () => {
    const partial = deriveOrderFulfillmentProgress([
      { orderedQuantity: "1000", handedOverQuantity: "600" },
    ]);
    expect(partial.isFullyFulfilled).toBe(false);
    expect(partial.totalRemaining).toBe("400.0000");

    const done = deriveOrderFulfillmentProgress([
      { orderedQuantity: "1000", handedOverQuantity: "1000" },
    ]);
    expect(done.isFullyFulfilled).toBe(true);
    expect(done.totalRemaining).toBe("0.0000");
  });

  it("Scenario N: reconciles returned goods inspection split (restock/quarantine/damaged/rejected)", () => {
    expect(
      reconcileReturnInspection({
        returnedQty: "50",
        approvedRestockQty: "40",
        quarantinedQty: "0",
        damagedQty: "10",
        rejectedQty: "0",
      })
    ).toBe(true);

    expect(
      reconcileReturnInspection({
        returnedQty: "50",
        approvedRestockQty: "40",
        quarantinedQty: "0",
        damagedQty: "5",
        rejectedQty: "0",
      })
    ).toBe(false);
  });

  it("Validates Phase 13 Zod contracts and RBAC warehouse permissions", () => {
    const uuid = "11111111-1111-4111-8111-111111111111";
    expect(
      createHierarchicalLocationSchema.safeParse({
        warehouseId: uuid,
        locationType: "shelf",
        code: "RACK-A-S2",
        name: "Rack A Shelf 2",
      }).success
    ).toBe(true);

    expect(
      createInboundReceiptSchema.safeParse({
        warehouseId: uuid,
        sourceType: "manufacturing_fg",
        alreadyPostedUpstream: true,
        receivingDate: "2026-12-20",
        idempotencyKey: "inb-1234",
        lines: [
          {
            inventoryItemId: uuid,
            expectedQuantity: "1000",
            receivedQuantity: "1000",
            acceptedQuantity: "1000",
          },
        ],
      }).success
    ).toBe(true);

    expect(
      createFulfillmentOrderSchema.safeParse({
        sourceOrderNumber: "ORD-1001",
        lines: [{ inventoryItemId: uuid, orderedQuantity: "100" }],
      }).success
    ).toBe(true);

    expect(
      dispatchHandoverSchema.safeParse({
        fulfillmentOrderId: uuid,
        carrierOrReceiverName: "Fleet Dispatch",
        idempotencyKey: "hnd-1234",
      }).success
    ).toBe(true);

    expect(
      inspectReturnSchema.safeParse({
        returnReceiptId: uuid,
        approvedRestockQty: "40",
        rejectedQty: "10",
        idempotencyKey: "ret-insp-1",
      }).success
    ).toBe(true);

    expect(ROLE_PERMISSION_MATRIX.factory_owner).toContain(
      PERMISSION_CODES.WAREHOUSE_SETTINGS_MANAGE
    );
    expect(ROLE_PERMISSION_MATRIX.factory_manager).toContain(
      PERMISSION_CODES.WAREHOUSE_DISPATCH_HANDOVER
    );
    expect(ROLE_PERMISSION_MATRIX.factory_employee).toContain(
      PERMISSION_CODES.WAREHOUSE_PICKING_EXECUTE
    );
    expect(ROLE_PERMISSION_MATRIX.factory_employee).not.toContain(
      PERMISSION_CODES.WAREHOUSE_SETTINGS_MANAGE
    );
  });
});
