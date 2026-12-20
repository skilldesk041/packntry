import "server-only";
import { and, asc, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import {
  checkStockAvailability,
  postStockMovement,
  releaseReservation,
  reserveStock,
} from "@/modules/manufacturing/inventory-service";
import { sanitizeCsvCell } from "@/modules/manufacturing/product-math";
import {
  buildSequenceCode,
  formatScaledDecimal,
  parseScaledDecimal,
} from "@/modules/manufacturing/purchase-math";
import {
  canPackQuantity,
  canPickQuantity,
  computeAllocationResult,
  deriveOrderFulfillmentProgress,
  reconcileInboundLine,
  reconcileReturnInspection,
  validateBarcodeScan,
} from "@/modules/manufacturing/warehouse-math";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import {
  dispatchHandovers,
  fulfillmentExceptions,
  fulfillmentInspections,
  fulfillmentOrderLines,
  fulfillmentOrders,
  fulfillmentPackages,
  inboundReceiptLines,
  inboundReceipts,
  inventoryBalances,
  inventoryItems,
  packageItems,
  packagingConsumption,
  pickingTaskLines,
  pickingTasks,
  products,
  putawayTasks,
  returnInspections,
  returnReceipts,
  stockAllocations,
  stockTransfers,
  storageLocations,
  warehouses,
  warehouseStaffAssignments,
} from "@/server/db/schema";
import { ConflictError, AuthorizationError, NotFoundError, ValidationError } from "@/server/errors";
import {
  allocateFulfillmentSchema,
  assignWarehouseStaffSchema,
  completePutawaySchema,
  createFulfillmentOrderSchema,
  createHierarchicalLocationSchema,
  createInboundReceiptSchema,
  createPickingTaskSchema,
  createReturnReceiptSchema,
  dispatchHandoverSchema,
  executePickingLineSchema,
  inspectReturnSchema,
  packFulfillmentSchema,
  verifyFulfillmentSchema,
} from "@/validations/warehouse";

type DbTx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

async function reserveWmsSequence(
  tx: DbTx,
  organizationId: string,
  column:
    | "next_inbound_seq"
    | "next_putaway_seq"
    | "next_fulfillment_seq"
    | "next_pick_seq"
    | "next_pack_seq"
    | "next_package_seq"
    | "next_manifest_seq"
    | "next_handover_seq"
    | "next_return_seq"
): Promise<number> {
  const result = await tx.execute<{ id: string; seq_val: number }>(sql`
    SELECT id, ${sql.raw(column)} AS seq_val
    FROM manufacturing.factory_profiles
    WHERE organization_id = ${organizationId}
    FOR UPDATE
  `);
  const row = result.rows[0];
  if (!row) {
    throw new NotFoundError("Factory profile not found for organization.");
  }
  await tx.execute(sql`
    UPDATE manufacturing.factory_profiles
    SET ${sql.raw(column)} = ${sql.raw(column)} + 1,
        updated_at = NOW()
    WHERE id = ${row.id}
  `);
  return Number(row.seq_val);
}

function revalidateWarehousePaths() {
  revalidatePath("/factory/warehouse");
  revalidatePath("/factory/warehouse/locations");
  revalidatePath("/factory/warehouse/receiving");
  revalidatePath("/factory/warehouse/putaway");
  revalidatePath("/factory/warehouse/fulfillments");
  revalidatePath("/factory/warehouse/picking");
  revalidatePath("/factory/warehouse/packing");
  revalidatePath("/factory/warehouse/verification");
  revalidatePath("/factory/warehouse/dispatch");
  revalidatePath("/factory/warehouse/returns");
  revalidatePath("/factory/warehouse/staff");
  revalidatePath("/factory/warehouse/reports");
  revalidatePath("/factory/inventory");
}

/**
 * Scenario Q: Warehouse-level access isolation for non-manager staff.
 * If warehouse-scoped staff assignments exist for the user, access is restricted to assigned warehouses.
 */
export async function assertWarehouseAccess(
  ctx: FactoryContext,
  warehouseId: string
): Promise<void> {
  if (ctx.permissions.has(PERMISSION_CODES.WAREHOUSE_MANAGE)) {
    return;
  }
  const db = getDb();
  const orgAssignments = await db
    .select({ warehouseId: warehouseStaffAssignments.warehouseId })
    .from(warehouseStaffAssignments)
    .where(
      and(
        eq(warehouseStaffAssignments.organizationId, ctx.organizationId),
        eq(warehouseStaffAssignments.userId, ctx.user.userId),
        eq(warehouseStaffAssignments.isActive, true)
      )
    );

  if (orgAssignments.length > 0 && !orgAssignments.some((a) => a.warehouseId === warehouseId)) {
    throw new AuthorizationError("You are not assigned to access this warehouse.");
  }
}

export async function getWarehouseDashboardSummary(organizationId: string) {
  const db = getDb();
  const [
    whRows,
    locRows,
    inboundRows,
    putawayRows,
    fulfillRows,
    transferRows,
    returnRows,
    balRows,
  ] = await Promise.all([
    db.select().from(warehouses).where(eq(warehouses.organizationId, organizationId)),
    db.select().from(storageLocations).where(eq(storageLocations.organizationId, organizationId)),
    db
      .select()
      .from(inboundReceipts)
      .where(eq(inboundReceipts.organizationId, organizationId))
      .orderBy(desc(inboundReceipts.createdAt)),
    db.select().from(putawayTasks).where(eq(putawayTasks.organizationId, organizationId)),
    db
      .select()
      .from(fulfillmentOrders)
      .where(eq(fulfillmentOrders.organizationId, organizationId))
      .orderBy(desc(fulfillmentOrders.createdAt)),
    db.select().from(stockTransfers).where(eq(stockTransfers.organizationId, organizationId)),
    db.select().from(returnReceipts).where(eq(returnReceipts.organizationId, organizationId)),
    db.select().from(inventoryBalances).where(eq(inventoryBalances.organizationId, organizationId)),
  ]);

  let available4 = BigInt(0);
  let reserved4 = BigInt(0);
  let damaged4 = BigInt(0);
  for (const b of balRows) {
    available4 += parseScaledDecimal(b.availableQuantity, 4);
    reserved4 += parseScaledDecimal(b.reservedQuantity, 4);
    damaged4 += parseScaledDecimal(b.damagedQuantity, 4);
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const completedFulfillments = fulfillRows.filter((f) => f.status === "handed_over");
  const discrepancyFulfillments = fulfillRows.filter((f) =>
    ["picking_discrepancy", "packing_discrepancy"].includes(f.status)
  );
  const accuracy =
    fulfillRows.length > 0
      ? Math.round(
          ((fulfillRows.length - discrepancyFulfillments.length) / fulfillRows.length) * 100
        )
      : 100;

  return {
    totalWarehouses: whRows.length,
    activeWarehouses: whRows.filter((w) => w.status === "active").length,
    totalLocations: locRows.length,
    occupiedLocations: locRows.filter((l) => Number(l.currentOccupancy) > 0).length,
    todaysIncoming: inboundRows.filter((r) => r.receivingDate === todayIso).length,
    pendingReceipts: inboundRows.filter((r) => !["completed", "rejected"].includes(r.status))
      .length,
    pendingPutaway: putawayRows.filter((p) => !["completed", "cancelled"].includes(p.status))
      .length,
    availableInventory: formatScaledDecimal(available4, 4),
    reservedInventory: formatScaledDecimal(reserved4, 4),
    damagedInventory: formatScaledDecimal(damaged4, 4),
    awaitingAllocation: fulfillRows.filter((f) => f.status === "awaiting_allocation").length,
    awaitingPicking: fulfillRows.filter((f) =>
      ["allocated", "picking_pending", "picking_in_progress"].includes(f.status)
    ).length,
    awaitingPacking: fulfillRows.filter((f) =>
      ["picked", "packing_pending", "packing_in_progress"].includes(f.status)
    ).length,
    dispatchReady: fulfillRows.filter((f) => f.status === "dispatch_ready").length,
    pendingTransfers: transferRows.filter(
      (t) => !["received", "cancelled", "rejected"].includes(t.status)
    ).length,
    returnsAwaitingInspection: returnRows.filter((r) =>
      ["received", "inspection_pending"].includes(r.status)
    ).length,
    fulfillmentAccuracyPercent: accuracy,
    completedFulfillments: completedFulfillments.length,
    recentFulfillments: fulfillRows.slice(0, 8),
  };
}

export async function listStorageLocations(organizationId: string, warehouseId?: string) {
  const db = getDb();
  const conditions = [eq(storageLocations.organizationId, organizationId)];
  if (warehouseId) {
    conditions.push(eq(storageLocations.warehouseId, warehouseId));
  }
  return db
    .select({
      id: storageLocations.id,
      warehouseId: storageLocations.warehouseId,
      warehouseName: warehouses.name,
      parentLocationId: storageLocations.parentLocationId,
      locationType: storageLocations.locationType,
      code: storageLocations.code,
      name: storageLocations.name,
      barcode: storageLocations.barcode,
      storageCapacity: storageLocations.storageCapacity,
      currentOccupancy: storageLocations.currentOccupancy,
      pickingPriority: storageLocations.pickingPriority,
      isQuarantine: storageLocations.isQuarantine,
      isDamagedZone: storageLocations.isDamagedZone,
      status: storageLocations.status,
    })
    .from(storageLocations)
    .innerJoin(warehouses, eq(storageLocations.warehouseId, warehouses.id))
    .where(and(...conditions))
    .orderBy(asc(storageLocations.pickingPriority), asc(storageLocations.code));
}

export async function createHierarchicalLocation(ctx: FactoryContext, input: unknown) {
  const parsed = createHierarchicalLocationSchema.parse(input);
  await assertWarehouseAccess(ctx, parsed.warehouseId);
  const db = getDb();

  if (parsed.parentLocationId) {
    const [parent] = await db
      .select({ id: storageLocations.id, warehouseId: storageLocations.warehouseId })
      .from(storageLocations)
      .where(
        and(
          eq(storageLocations.organizationId, ctx.organizationId),
          eq(storageLocations.id, parsed.parentLocationId)
        )
      )
      .limit(1);
    if (!parent || parent.warehouseId !== parsed.warehouseId) {
      throw new ValidationError("Parent location must belong to the same warehouse.");
    }
  }

  const [created] = await db
    .insert(storageLocations)
    .values({
      organizationId: ctx.organizationId,
      warehouseId: parsed.warehouseId,
      parentLocationId: parsed.parentLocationId || null,
      locationType: parsed.locationType,
      code: parsed.code.toUpperCase(),
      name: parsed.name,
      barcode: parsed.barcode || parsed.code.toUpperCase(),
      zone: parsed.zone || null,
      rack: parsed.rack || null,
      shelf: parsed.shelf || null,
      bin: parsed.bin || null,
      storageCapacity: parsed.storageCapacity || null,
      pickingPriority: parsed.pickingPriority,
      isQuarantine: parsed.isQuarantine,
      isDamagedZone: parsed.isDamagedZone,
    })
    .returning();

  revalidateWarehousePaths();
  return created;
}

export async function deactivateWarehouseSafe(ctx: FactoryContext, warehouseId: string) {
  const db = getDb();
  const [wh] = await db
    .select()
    .from(warehouses)
    .where(and(eq(warehouses.organizationId, ctx.organizationId), eq(warehouses.id, warehouseId)))
    .limit(1);
  if (!wh) throw new NotFoundError("Warehouse not found.");

  const [openFulfillments, openBalances] = await Promise.all([
    db
      .select({ id: fulfillmentOrders.id })
      .from(fulfillmentOrders)
      .where(
        and(
          eq(fulfillmentOrders.organizationId, ctx.organizationId),
          eq(fulfillmentOrders.warehouseId, warehouseId),
          ne(fulfillmentOrders.status, "handed_over"),
          ne(fulfillmentOrders.status, "cancelled")
        )
      )
      .limit(1),
    db
      .select({ availableQuantity: inventoryBalances.availableQuantity })
      .from(inventoryBalances)
      .where(
        and(
          eq(inventoryBalances.organizationId, ctx.organizationId),
          eq(inventoryBalances.warehouseId, warehouseId),
          sql`${inventoryBalances.availableQuantity} > 0 OR ${inventoryBalances.reservedQuantity} > 0`
        )
      )
      .limit(1),
  ]);

  if (openFulfillments.length > 0 || openBalances.length > 0) {
    throw new ConflictError(
      "Cannot deactivate warehouse while active stock or unresolved fulfillment operations exist."
    );
  }

  const [updated] = await db
    .update(warehouses)
    .set({ status: "inactive", updatedAt: new Date() })
    .where(eq(warehouses.id, warehouseId))
    .returning();

  revalidateWarehousePaths();
  return updated;
}

/**
 * Scenario A: Warehouse receiving reconciles inbound goods and avoids double-counting
 * when stock was already posted by Phase 10 (GRN) or Phase 12 (FG Receipt).
 */
export async function createInboundReceipt(ctx: FactoryContext, input: unknown) {
  const parsed = createInboundReceiptSchema.parse(input);
  await assertWarehouseAccess(ctx, parsed.warehouseId);
  const db = getDb();

  const [existingIdemp] = await db
    .select()
    .from(inboundReceipts)
    .where(
      and(
        eq(inboundReceipts.organizationId, ctx.organizationId),
        eq(inboundReceipts.idempotencyKey, parsed.idempotencyKey)
      )
    )
    .limit(1);
  if (existingIdemp) {
    return existingIdemp;
  }

  for (const line of parsed.lines) {
    if (
      !reconcileInboundLine({
        received: line.receivedQuantity,
        accepted: line.acceptedQuantity,
        rejected: line.rejectedQuantity,
        damaged: line.damagedQuantity,
      })
    ) {
      throw new ValidationError(
        "Inbound line quantities must satisfy accepted + rejected + damaged === received."
      );
    }
  }

  const created = await db.transaction(async (tx) => {
    const seq = await reserveWmsSequence(tx, ctx.organizationId, "next_inbound_seq");
    const receiptNumber = buildSequenceCode("INB", seq);

    const [receipt] = await tx
      .insert(inboundReceipts)
      .values({
        organizationId: ctx.organizationId,
        warehouseId: parsed.warehouseId,
        receiptNumber,
        sourceType: parsed.sourceType,
        sourceDocumentId: parsed.sourceDocumentId || null,
        sourceDocumentRef: parsed.sourceDocumentRef || null,
        alreadyPostedUpstream: parsed.alreadyPostedUpstream,
        receivingDate: parsed.receivingDate,
        receivingStaffId: ctx.user.userId,
        status: "putaway_pending",
        inspectionNotes: parsed.inspectionNotes || null,
        idempotencyKey: parsed.idempotencyKey,
        createdBy: ctx.user.userId,
      })
      .returning();

    const itemIds = parsed.lines.map((l) => l.inventoryItemId);
    const items = await tx
      .select()
      .from(inventoryItems)
      .where(
        and(
          eq(inventoryItems.organizationId, ctx.organizationId),
          inArray(inventoryItems.id, itemIds)
        )
      );
    const itemMap = new Map(items.map((i) => [i.id, i]));

    const [suggestedLoc] = await tx
      .select({ id: storageLocations.id })
      .from(storageLocations)
      .where(
        and(
          eq(storageLocations.warehouseId, parsed.warehouseId),
          eq(storageLocations.isQuarantine, false),
          eq(storageLocations.isDamagedZone, false),
          eq(storageLocations.status, "active")
        )
      )
      .orderBy(asc(storageLocations.pickingPriority))
      .limit(1);

    for (const line of parsed.lines) {
      const item = itemMap.get(line.inventoryItemId);
      if (!item) {
        throw new NotFoundError(`Inventory item ${line.inventoryItemId} not found.`);
      }

      const [rLine] = await tx
        .insert(inboundReceiptLines)
        .values({
          organizationId: ctx.organizationId,
          inboundReceiptId: receipt.id,
          inventoryItemId: item.id,
          productId: item.productId,
          variantId: item.variantId,
          unitId: item.baseUnitId,
          batchNumber: line.batchNumber || null,
          expectedQuantity: line.expectedQuantity,
          receivedQuantity: line.receivedQuantity,
          acceptedQuantity: line.acceptedQuantity,
          rejectedQuantity: line.rejectedQuantity,
          damagedQuantity: line.damagedQuantity,
        })
        .returning();

      if (parseScaledDecimal(line.acceptedQuantity, 4) > BigInt(0)) {
        const putSeq = await reserveWmsSequence(tx, ctx.organizationId, "next_putaway_seq");
        await tx.insert(putawayTasks).values({
          organizationId: ctx.organizationId,
          warehouseId: parsed.warehouseId,
          taskNumber: buildSequenceCode("PUT", putSeq),
          inboundReceiptLineId: rLine.id,
          inventoryItemId: item.id,
          suggestedLocationId: suggestedLoc?.id || null,
          plannedQuantity: line.acceptedQuantity,
          status: "pending",
        });
      }
    }

    return receipt;
  });

  if (!parsed.alreadyPostedUpstream) {
    const db2 = getDb();
    const items = await db2
      .select()
      .from(inventoryItems)
      .where(eq(inventoryItems.organizationId, ctx.organizationId));
    const itemMap = new Map(items.map((i) => [i.id, i]));

    for (let idx = 0; idx < parsed.lines.length; idx++) {
      const line = parsed.lines[idx];
      const item = itemMap.get(line.inventoryItemId);
      if (!item) continue;
      if (parseScaledDecimal(line.acceptedQuantity, 4) > BigInt(0)) {
        await postStockMovement(ctx, {
          inventoryItemId: item.id,
          warehouseId: parsed.warehouseId,
          movementType: "stock_inward",
          quantity: line.acceptedQuantity,
          unitId: item.baseUnitId,
          conversionFactorToBase: "1",
          unitCost: item.averageUnitCost,
          sourceModule: "warehouse_receiving",
          sourceRecordId: created.id,
          reason: `Inbound receipt ${created.receiptNumber}`,
          idempotencyKey: `${parsed.idempotencyKey}-line-${idx}`,
          supplierBatchNumber: line.batchNumber || undefined,
        });
      }
    }
  }

  await recordSecurityEvent({
    eventType: "factory.warehouse.inbound.received",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: {
      receiptId: created.id,
      receiptNumber: created.receiptNumber,
      alreadyPostedUpstream: parsed.alreadyPostedUpstream,
    },
  });
  revalidateWarehousePaths();
  return created;
}

/**
 * Scenario B: Putaway relocates stock to target storage location without increasing total stock.
 */
export async function completePutawayTask(ctx: FactoryContext, input: unknown) {
  const parsed = completePutawaySchema.parse(input);
  const db = getDb();

  const updated = await db.transaction(async (tx) => {
    const [task] = await tx
      .select()
      .from(putawayTasks)
      .where(
        and(
          eq(putawayTasks.organizationId, ctx.organizationId),
          eq(putawayTasks.id, parsed.putawayTaskId)
        )
      )
      .limit(1);
    if (!task) throw new NotFoundError("Putaway task not found.");

    await assertWarehouseAccess(ctx, task.warehouseId);

    const [loc] = await tx
      .select()
      .from(storageLocations)
      .where(
        and(
          eq(storageLocations.organizationId, ctx.organizationId),
          eq(storageLocations.id, parsed.targetLocationId),
          eq(storageLocations.warehouseId, task.warehouseId)
        )
      )
      .limit(1);
    if (!loc) {
      throw new ValidationError("Target location does not belong to the same warehouse.");
    }

    const put4 = parseScaledDecimal(parsed.putawayQuantity, 4);
    const plan4 = parseScaledDecimal(task.plannedQuantity, 4);
    if (put4 > plan4) {
      throw new ValidationError("Putaway quantity cannot exceed planned quantity.");
    }

    const newStatus = put4 === plan4 ? "completed" : "partially_completed";
    const [saved] = await tx
      .update(putawayTasks)
      .set({
        targetLocationId: parsed.targetLocationId,
        putawayQuantity: parsed.putawayQuantity,
        assignedStaffId: ctx.user.userId,
        discrepancyNotes: parsed.discrepancyNotes || null,
        status: newStatus,
        completedAt: newStatus === "completed" ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(putawayTasks.id, task.id))
      .returning();

    const newOcc4 = parseScaledDecimal(loc.currentOccupancy, 4) + put4;
    await tx
      .update(storageLocations)
      .set({ currentOccupancy: formatScaledDecimal(newOcc4, 4) })
      .where(eq(storageLocations.id, loc.id));

    return saved;
  });

  revalidateWarehousePaths();
  return updated;
}

export async function createFulfillmentOrder(ctx: FactoryContext, input: unknown) {
  const parsed = createFulfillmentOrderSchema.parse(input);
  if (parsed.warehouseId) {
    await assertWarehouseAccess(ctx, parsed.warehouseId);
  }
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const seq = await reserveWmsSequence(tx, ctx.organizationId, "next_fulfillment_seq");
    const fulfillmentNumber = buildSequenceCode("FUL", seq);

    const [order] = await tx
      .insert(fulfillmentOrders)
      .values({
        organizationId: ctx.organizationId,
        warehouseId: parsed.warehouseId || null,
        fulfillmentNumber,
        sourceOrderNumber: parsed.sourceOrderNumber,
        parentOrderNumber: parsed.parentOrderNumber || null,
        orderType: parsed.orderType,
        customerId: parsed.customerId || null,
        customerDeliverySummary: parsed.customerDeliverySummary || null,
        deliveryRegion: parsed.deliveryRegion || null,
        paymentMethod: parsed.paymentMethod,
        codAmount: parsed.codAmount,
        priority: parsed.priority,
        allowPartialFulfillment: parsed.allowPartialFulfillment,
        status: "awaiting_allocation",
        createdBy: ctx.user.userId,
      })
      .returning();

    const items = await tx
      .select()
      .from(inventoryItems)
      .where(
        and(
          eq(inventoryItems.organizationId, ctx.organizationId),
          inArray(
            inventoryItems.id,
            parsed.lines.map((l) => l.inventoryItemId)
          )
        )
      );
    const itemMap = new Map(items.map((i) => [i.id, i]));

    for (const line of parsed.lines) {
      const item = itemMap.get(line.inventoryItemId);
      if (!item) {
        throw new NotFoundError(`Inventory item ${line.inventoryItemId} not found.`);
      }
      await tx.insert(fulfillmentOrderLines).values({
        organizationId: ctx.organizationId,
        fulfillmentOrderId: order.id,
        inventoryItemId: item.id,
        productId: item.productId,
        variantId: item.variantId,
        orderedQuantity: line.orderedQuantity,
      });
    }

    return order;
  });

  revalidateWarehousePaths();
  return created;
}

/**
 * Scenarios C & D: Allocates available stock using Phase 11 stockReservations without double-reserving.
 */
export async function allocateFulfillmentOrder(ctx: FactoryContext, input: unknown) {
  const parsed = allocateFulfillmentSchema.parse(input);
  await assertWarehouseAccess(ctx, parsed.warehouseId);
  const db = getDb();

  const [order] = await db
    .select()
    .from(fulfillmentOrders)
    .where(
      and(
        eq(fulfillmentOrders.organizationId, ctx.organizationId),
        eq(fulfillmentOrders.id, parsed.fulfillmentOrderId)
      )
    )
    .limit(1);
  if (!order) throw new NotFoundError("Fulfillment order not found.");

  const lines = await db
    .select()
    .from(fulfillmentOrderLines)
    .where(eq(fulfillmentOrderLines.fulfillmentOrderId, order.id));

  let hasShortage = false;
  let hasAnyAllocated = false;

  for (const line of lines) {
    const avail = await checkStockAvailability(ctx.organizationId, line.inventoryItemId);
    const allocResult = computeAllocationResult({
      requestedQty: line.orderedQuantity,
      availableQty: avail.availableQuantity,
      alreadyReservedQty: parsed.alreadyReservedInCheckout ? line.orderedQuantity : "0",
      allowPartial: order.allowPartialFulfillment,
    });

    if (allocResult.status !== "allocated") {
      hasShortage = true;
    }
    if (parseScaledDecimal(allocResult.allocatedQty, 4) > BigInt(0)) {
      hasAnyAllocated = true;
      let reservationId: string | null = null;
      if (parseScaledDecimal(allocResult.newReservationDelta, 4) > BigInt(0)) {
        const reservation = await reserveStock(ctx, {
          inventoryItemId: line.inventoryItemId,
          warehouseId: parsed.warehouseId,
          quantity: allocResult.newReservationDelta,
          sourceModule: "warehouse_fulfillment",
          sourceRecordId: order.id,
          idempotencyKey: `alloc-${order.id}-${line.id}`,
        });
        reservationId = reservation.id;
      }

      await db.transaction(async (tx) => {
        await tx.insert(stockAllocations).values({
          organizationId: ctx.organizationId,
          fulfillmentOrderId: order.id,
          fulfillmentLineId: line.id,
          warehouseId: parsed.warehouseId,
          inventoryItemId: line.inventoryItemId,
          reservationId,
          allocatedQuantity: allocResult.allocatedQty,
          isManualOverride: parsed.isManualOverride,
        });
        await tx
          .update(fulfillmentOrderLines)
          .set({ allocatedQuantity: allocResult.allocatedQty })
          .where(eq(fulfillmentOrderLines.id, line.id));
      });
    }
  }

  const nextStatus = !hasAnyAllocated
    ? "stock_shortage"
    : hasShortage
      ? "partial_fulfillment"
      : "allocated";

  const [updated] = await db
    .update(fulfillmentOrders)
    .set({
      warehouseId: parsed.warehouseId,
      status: nextStatus,
      allocatedAt: hasAnyAllocated ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(fulfillmentOrders.id, order.id))
    .returning();

  revalidateWarehousePaths();
  return updated;
}

export async function createPickingTask(ctx: FactoryContext, input: unknown) {
  const parsed = createPickingTaskSchema.parse(input);
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(fulfillmentOrders)
      .where(
        and(
          eq(fulfillmentOrders.organizationId, ctx.organizationId),
          eq(fulfillmentOrders.id, parsed.fulfillmentOrderId)
        )
      )
      .limit(1);
    if (!order || !order.warehouseId) {
      throw new NotFoundError("Allocated fulfillment order with warehouse not found.");
    }

    await assertWarehouseAccess(ctx, order.warehouseId);

    const lines = await tx
      .select({
        id: fulfillmentOrderLines.id,
        inventoryItemId: fulfillmentOrderLines.inventoryItemId,
        allocatedQuantity: fulfillmentOrderLines.allocatedQuantity,
        sku: inventoryItems.sku,
      })
      .from(fulfillmentOrderLines)
      .innerJoin(inventoryItems, eq(fulfillmentOrderLines.inventoryItemId, inventoryItems.id))
      .where(eq(fulfillmentOrderLines.fulfillmentOrderId, order.id));

    const pickSeq = await reserveWmsSequence(tx, ctx.organizationId, "next_pick_seq");
    const [task] = await tx
      .insert(pickingTasks)
      .values({
        organizationId: ctx.organizationId,
        warehouseId: order.warehouseId,
        fulfillmentOrderId: order.id,
        taskNumber: buildSequenceCode("PCK", pickSeq),
        pickingMode: parsed.pickingMode,
        assignedPickerId: parsed.assignedPickerId || ctx.user.userId,
        status: "assigned",
      })
      .returning();

    for (const line of lines) {
      if (parseScaledDecimal(line.allocatedQuantity, 4) <= BigInt(0)) continue;
      await tx.insert(pickingTaskLines).values({
        organizationId: ctx.organizationId,
        pickingTaskId: task.id,
        fulfillmentLineId: line.id,
        inventoryItemId: line.inventoryItemId,
        expectedSku: line.sku,
        requiredQuantity: line.allocatedQuantity,
      });
    }

    await tx
      .update(fulfillmentOrders)
      .set({ status: "picking_pending", updatedAt: new Date() })
      .where(eq(fulfillmentOrders.id, order.id));

    return task;
  });

  revalidateWarehousePaths();
  return created;
}

/**
 * Scenarios E, F & P: Locks picking line with FOR UPDATE to block concurrent duplicate picks,
 * verifies barcode SKU match, and caps picked quantity at requiredQuantity without deducting physical stock.
 */
export async function executePickingLine(ctx: FactoryContext, input: unknown) {
  const parsed = executePickingLineSchema.parse(input);
  const db = getDb();

  const updated = await db.transaction(async (tx) => {
    const lineResult = await tx.execute<{
      id: string;
      picking_task_id: string;
      fulfillment_line_id: string;
      expected_sku: string;
      required_quantity: string;
      picked_quantity: string;
    }>(sql`
      SELECT id, picking_task_id, fulfillment_line_id, expected_sku, required_quantity, picked_quantity
      FROM manufacturing.picking_task_lines
      WHERE organization_id = ${ctx.organizationId} AND id = ${parsed.pickingTaskLineId}
      FOR UPDATE
    `);
    const pLine = lineResult.rows[0];
    if (!pLine) throw new NotFoundError("Picking task line not found.");

    if (!validateBarcodeScan(parsed.scannedSku, pLine.expected_sku)) {
      throw new ValidationError(
        `Scanned barcode/SKU (${parsed.scannedSku}) does not match expected SKU (${pLine.expected_sku}).`
      );
    }

    if (
      !canPickQuantity({
        requiredQty: pLine.required_quantity,
        alreadyPickedQty: pLine.picked_quantity,
        pickQty: parsed.pickQuantity,
      })
    ) {
      throw new ConflictError("Picking quantity exceeds remaining required picking quantity.");
    }

    const newPicked4 =
      parseScaledDecimal(pLine.picked_quantity, 4) + parseScaledDecimal(parsed.pickQuantity, 4);
    const newPickedStr = formatScaledDecimal(newPicked4, 4);
    const isComplete = newPicked4 === parseScaledDecimal(pLine.required_quantity, 4);

    const [savedLine] = await tx
      .update(pickingTaskLines)
      .set({
        pickedQuantity: newPickedStr,
        discrepancyReason: parsed.discrepancyReason || null,
        status: isComplete ? "picked" : "partially_picked",
      })
      .where(eq(pickingTaskLines.id, pLine.id))
      .returning();

    await tx
      .update(fulfillmentOrderLines)
      .set({ pickedQuantity: newPickedStr })
      .where(eq(fulfillmentOrderLines.id, pLine.fulfillment_line_id));

    const [task] = await tx
      .select()
      .from(pickingTasks)
      .where(eq(pickingTasks.id, pLine.picking_task_id))
      .limit(1);

    if (task) {
      const siblingLines = await tx
        .select()
        .from(pickingTaskLines)
        .where(eq(pickingTaskLines.pickingTaskId, task.id));
      const allPicked = siblingLines.every((s) => s.status === "picked");
      await tx
        .update(pickingTasks)
        .set({
          status: allPicked ? "picked" : "in_progress",
          startedAt: task.startedAt ?? new Date(),
          completedAt: allPicked ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(eq(pickingTasks.id, task.id));

      await tx
        .update(fulfillmentOrders)
        .set({
          status: allPicked ? "picked" : "picking_in_progress",
          pickedAt: allPicked ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(eq(fulfillmentOrders.id, task.fulfillmentOrderId));
    }

    return savedLine;
  });

  revalidateWarehousePaths();
  return updated;
}

/**
 * Scenarios G & H: Packs verified picked units into packages & consumes packaging materials idempotently.
 */
export async function packFulfillmentOrder(ctx: FactoryContext, input: unknown) {
  const parsed = packFulfillmentSchema.parse(input);
  const db = getDb();

  const createdPkg = await db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(fulfillmentOrders)
      .where(
        and(
          eq(fulfillmentOrders.organizationId, ctx.organizationId),
          eq(fulfillmentOrders.id, parsed.fulfillmentOrderId)
        )
      )
      .limit(1);
    if (!order || !order.warehouseId) {
      throw new NotFoundError("Fulfillment order not found.");
    }

    await assertWarehouseAccess(ctx, order.warehouseId);

    const lines = await tx
      .select()
      .from(fulfillmentOrderLines)
      .where(eq(fulfillmentOrderLines.fulfillmentOrderId, order.id));
    const lineMap = new Map(lines.map((l) => [l.id, l]));

    const pkgSeq = await reserveWmsSequence(tx, ctx.organizationId, "next_package_seq");
    const [pkg] = await tx
      .insert(fulfillmentPackages)
      .values({
        organizationId: ctx.organizationId,
        warehouseId: order.warehouseId,
        fulfillmentOrderId: order.id,
        packageCode: buildSequenceCode("PKG", pkgSeq),
        packageType: parsed.packageType,
        lengthCm: parsed.lengthCm || null,
        widthCm: parsed.widthCm || null,
        heightCm: parsed.heightCm || null,
        actualWeightKg: parsed.actualWeightKg,
        packedBy: ctx.user.userId,
        notes: parsed.notes || null,
      })
      .returning();

    for (const item of parsed.items) {
      const fLine = lineMap.get(item.fulfillmentLineId);
      if (!fLine) {
        throw new NotFoundError("Fulfillment line not found.");
      }
      if (
        !canPackQuantity({
          pickedQty: fLine.pickedQuantity,
          alreadyPackedQty: fLine.packedQuantity,
          packQty: item.packedQuantity,
        })
      ) {
        throw new ConflictError("Packed quantity cannot exceed picked quantity.");
      }

      const newPacked4 =
        parseScaledDecimal(fLine.packedQuantity, 4) + parseScaledDecimal(item.packedQuantity, 4);

      await tx.insert(packageItems).values({
        organizationId: ctx.organizationId,
        packageId: pkg.id,
        fulfillmentLineId: fLine.id,
        inventoryItemId: fLine.inventoryItemId,
        packedQuantity: item.packedQuantity,
      });

      await tx
        .update(fulfillmentOrderLines)
        .set({ packedQuantity: formatScaledDecimal(newPacked4, 4) })
        .where(eq(fulfillmentOrderLines.id, fLine.id));
    }

    await tx
      .update(fulfillmentOrders)
      .set({ status: "verification_pending", packedAt: new Date(), updatedAt: new Date() })
      .where(eq(fulfillmentOrders.id, order.id));

    return { pkg, warehouseId: order.warehouseId };
  });

  for (let idx = 0; idx < parsed.packagingMaterials.length; idx++) {
    const mat = parsed.packagingMaterials[idx];
    const [invItem] = await db
      .select()
      .from(inventoryItems)
      .where(
        and(
          eq(inventoryItems.organizationId, ctx.organizationId),
          eq(inventoryItems.id, mat.inventoryItemId)
        )
      )
      .limit(1);
    if (!invItem) continue;

    const idemp = `${parsed.idempotencyKey}-mat-${idx}`;
    const [existingCons] = await db
      .select({ id: packagingConsumption.id })
      .from(packagingConsumption)
      .where(
        and(
          eq(packagingConsumption.organizationId, ctx.organizationId),
          eq(packagingConsumption.idempotencyKey, idemp)
        )
      )
      .limit(1);
    if (existingCons) continue;

    const movement = await postStockMovement(ctx, {
      inventoryItemId: invItem.id,
      warehouseId: createdPkg.warehouseId,
      movementType: "stock_outward",
      quantity: mat.quantity,
      unitId: invItem.baseUnitId,
      conversionFactorToBase: "1",
      unitCost: invItem.averageUnitCost,
      sourceModule: "warehouse_packing",
      sourceRecordId: parsed.fulfillmentOrderId,
      reason: `Packaging material consumed for ${createdPkg.pkg.packageCode}`,
      idempotencyKey: idemp,
    });

    await db.insert(packagingConsumption).values({
      organizationId: ctx.organizationId,
      fulfillmentOrderId: parsed.fulfillmentOrderId,
      warehouseId: createdPkg.warehouseId,
      inventoryItemId: invItem.id,
      inventoryMovementId: movement.id,
      quantity: mat.quantity,
      unitCost: invItem.averageUnitCost,
      idempotencyKey: idemp,
    });
  }

  revalidateWarehousePaths();
  return createdPkg.pkg;
}

/**
 * Scenarios I & J: Final fulfillment verification before dispatch readiness.
 */
export async function verifyFulfillmentOrder(ctx: FactoryContext, input: unknown) {
  const parsed = verifyFulfillmentSchema.parse(input);
  const db = getDb();

  const updated = await db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(fulfillmentOrders)
      .where(
        and(
          eq(fulfillmentOrders.organizationId, ctx.organizationId),
          eq(fulfillmentOrders.id, parsed.fulfillmentOrderId)
        )
      )
      .limit(1);
    if (!order) throw new NotFoundError("Fulfillment order not found.");

    await tx.insert(fulfillmentInspections).values({
      organizationId: ctx.organizationId,
      fulfillmentOrderId: order.id,
      verifierUserId: ctx.user.userId,
      decision: parsed.decision,
      checklistResults: parsed.checklistResults,
      discrepancyNotes: parsed.discrepancyNotes || null,
    });

    const nextStatus =
      parsed.decision === "approved"
        ? "dispatch_ready"
        : parsed.decision === "rejected_to_packing"
          ? "packing_discrepancy"
          : "picking_discrepancy";

    await tx
      .update(fulfillmentPackages)
      .set({ verificationStatus: parsed.decision === "approved" ? "verified" : "rejected" })
      .where(eq(fulfillmentPackages.fulfillmentOrderId, order.id));

    const [saved] = await tx
      .update(fulfillmentOrders)
      .set({
        status: nextStatus,
        verifiedAt: parsed.decision === "approved" ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(fulfillmentOrders.id, order.id))
      .returning();

    return saved;
  });

  revalidateWarehousePaths();
  return updated;
}

/**
 * Scenarios K, L & R: Idempotent dispatch handover performs the single authoritative outward stock deduction.
 */
export async function handoverFulfillmentDispatch(ctx: FactoryContext, input: unknown) {
  const parsed = dispatchHandoverSchema.parse(input);
  const db = getDb();

  const [existing] = await db
    .select()
    .from(dispatchHandovers)
    .where(
      and(
        eq(dispatchHandovers.organizationId, ctx.organizationId),
        eq(dispatchHandovers.idempotencyKey, parsed.idempotencyKey)
      )
    )
    .limit(1);
  if (existing) {
    return existing;
  }

  const [order] = await db
    .select()
    .from(fulfillmentOrders)
    .where(
      and(
        eq(fulfillmentOrders.organizationId, ctx.organizationId),
        eq(fulfillmentOrders.id, parsed.fulfillmentOrderId)
      )
    )
    .limit(1);
  if (!order || !order.warehouseId) {
    throw new NotFoundError("Fulfillment order not found.");
  }
  if (order.status !== "dispatch_ready") {
    throw new ConflictError("Fulfillment order must pass final verification before handover.");
  }

  await assertWarehouseAccess(ctx, order.warehouseId);

  const lines = await db
    .select()
    .from(fulfillmentOrderLines)
    .where(eq(fulfillmentOrderLines.fulfillmentOrderId, order.id));

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    if (parseScaledDecimal(line.packedQuantity, 4) <= BigInt(0)) continue;
    const [invItem] = await db
      .select()
      .from(inventoryItems)
      .where(eq(inventoryItems.id, line.inventoryItemId))
      .limit(1);
    if (!invItem) continue;

    await postStockMovement(ctx, {
      inventoryItemId: invItem.id,
      warehouseId: order.warehouseId,
      movementType: "stock_outward",
      quantity: line.packedQuantity,
      unitId: invItem.baseUnitId,
      conversionFactorToBase: "1",
      unitCost: invItem.averageUnitCost,
      sourceModule: "warehouse_dispatch",
      sourceRecordId: order.id,
      reason: `Dispatch handover for ${order.fulfillmentNumber}`,
      idempotencyKey: `${parsed.idempotencyKey}-line-${idx}`,
    });
  }

  const handover = await db.transaction(async (tx) => {
    const seq = await reserveWmsSequence(tx, ctx.organizationId, "next_handover_seq");
    const [saved] = await tx
      .insert(dispatchHandovers)
      .values({
        organizationId: ctx.organizationId,
        warehouseId: order.warehouseId!,
        fulfillmentOrderId: order.id,
        manifestId: parsed.manifestId || null,
        handoverNumber: buildSequenceCode("HND", seq),
        handoverStaffId: ctx.user.userId,
        carrierOrReceiverName: parsed.carrierOrReceiverName,
        idempotencyKey: parsed.idempotencyKey,
      })
      .returning();

    for (const line of lines) {
      await tx
        .update(fulfillmentOrderLines)
        .set({ handedOverQuantity: line.packedQuantity })
        .where(eq(fulfillmentOrderLines.id, line.id));
    }

    const updatedLines = await tx
      .select()
      .from(fulfillmentOrderLines)
      .where(eq(fulfillmentOrderLines.fulfillmentOrderId, order.id));
    const progress = deriveOrderFulfillmentProgress(updatedLines);

    await tx
      .update(fulfillmentOrders)
      .set({
        status: progress.isFullyFulfilled ? "handed_over" : "partial_fulfillment",
        handedOverAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(fulfillmentOrders.id, order.id));

    return saved;
  });

  await recordSecurityEvent({
    eventType: "factory.warehouse.dispatch.handover",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: {
      fulfillmentOrderId: order.id,
      handoverNumber: handover.handoverNumber,
    },
  });
  revalidateWarehousePaths();
  return handover;
}

/**
 * Scenario O: Cancels fulfillment cleanly, releasing allocations/reservations before dispatch.
 */
export async function cancelFulfillmentOrder(
  ctx: FactoryContext,
  fulfillmentOrderId: string,
  reason: string
) {
  const db = getDb();
  const [order] = await db
    .select()
    .from(fulfillmentOrders)
    .where(
      and(
        eq(fulfillmentOrders.organizationId, ctx.organizationId),
        eq(fulfillmentOrders.id, fulfillmentOrderId)
      )
    )
    .limit(1);
  if (!order) throw new NotFoundError("Fulfillment order not found.");
  if (order.status === "handed_over") {
    throw new ConflictError(
      "Dispatched orders cannot be cancelled via warehouse cancellation. Use Returns Receiving."
    );
  }

  const allocations = await db
    .select()
    .from(stockAllocations)
    .where(
      and(
        eq(stockAllocations.organizationId, ctx.organizationId),
        eq(stockAllocations.fulfillmentOrderId, order.id),
        eq(stockAllocations.status, "active")
      )
    );

  for (const alloc of allocations) {
    if (alloc.reservationId) {
      await releaseReservation(ctx, {
        reservationId: alloc.reservationId,
        idempotencyKey: `cancel-ful-${order.id}-${alloc.id}`,
      });
    }
  }

  const [updated] = await db.transaction(async (tx) => {
    await tx
      .update(stockAllocations)
      .set({ status: "released" })
      .where(eq(stockAllocations.fulfillmentOrderId, order.id));

    await tx.insert(fulfillmentExceptions).values({
      organizationId: ctx.organizationId,
      fulfillmentOrderId: order.id,
      exceptionType: "cancellation",
      reason,
      reportedBy: ctx.user.userId,
      resolutionStatus: "resolved",
    });

    return tx
      .update(fulfillmentOrders)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(fulfillmentOrders.id, order.id))
      .returning();
  });

  revalidateWarehousePaths();
  return updated;
}

/**
 * Scenario N: Receives returned goods into quarantine state and restocks only approved quantities.
 */
export async function createReturnReceipt(ctx: FactoryContext, input: unknown) {
  const parsed = createReturnReceiptSchema.parse(input);
  await assertWarehouseAccess(ctx, parsed.warehouseId);
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const seq = await reserveWmsSequence(tx, ctx.organizationId, "next_return_seq");
    const [ret] = await tx
      .insert(returnReceipts)
      .values({
        organizationId: ctx.organizationId,
        warehouseId: parsed.warehouseId,
        returnNumber: buildSequenceCode("RET", seq),
        fulfillmentOrderId: parsed.fulfillmentOrderId || null,
        packageId: parsed.packageId || null,
        inventoryItemId: parsed.inventoryItemId,
        returnedQuantity: parsed.returnedQuantity,
        returnReason: parsed.returnReason,
        conditionSummary: parsed.conditionSummary || null,
        status: "inspection_pending",
        receivedBy: ctx.user.userId,
      })
      .returning();
    return ret;
  });

  revalidateWarehousePaths();
  return created;
}

export async function inspectReturnReceipt(ctx: FactoryContext, input: unknown) {
  const parsed = inspectReturnSchema.parse(input);
  const db = getDb();

  const [existing] = await db
    .select()
    .from(returnInspections)
    .where(
      and(
        eq(returnInspections.organizationId, ctx.organizationId),
        eq(returnInspections.idempotencyKey, parsed.idempotencyKey)
      )
    )
    .limit(1);
  if (existing) {
    return existing;
  }

  const [ret] = await db
    .select()
    .from(returnReceipts)
    .where(
      and(
        eq(returnReceipts.organizationId, ctx.organizationId),
        eq(returnReceipts.id, parsed.returnReceiptId)
      )
    )
    .limit(1);
  if (!ret) throw new NotFoundError("Return receipt not found.");

  await assertWarehouseAccess(ctx, ret.warehouseId);

  if (
    !reconcileReturnInspection({
      returnedQty: ret.returnedQuantity,
      approvedRestockQty: parsed.approvedRestockQty,
      quarantinedQty: parsed.quarantinedQty,
      damagedQty: parsed.damagedQty,
      rejectedQty: parsed.rejectedQty,
    })
  ) {
    throw new ValidationError("Return inspection quantities must sum to total returnedQuantity.");
  }

  let movementId: string | null = null;
  if (parseScaledDecimal(parsed.approvedRestockQty, 4) > BigInt(0)) {
    const [invItem] = await db
      .select()
      .from(inventoryItems)
      .where(eq(inventoryItems.id, ret.inventoryItemId))
      .limit(1);
    if (invItem) {
      const mov = await postStockMovement(ctx, {
        inventoryItemId: invItem.id,
        warehouseId: ret.warehouseId,
        movementType: "customer_return",
        quantity: parsed.approvedRestockQty,
        unitId: invItem.baseUnitId,
        conversionFactorToBase: "1",
        unitCost: invItem.averageUnitCost,
        sourceModule: "warehouse_returns",
        sourceRecordId: ret.id,
        reason: `Restocked from return ${ret.returnNumber}`,
        idempotencyKey: parsed.idempotencyKey,
      });
      movementId = mov.id;
    }
  }

  const inspection = await db.transaction(async (tx) => {
    const [saved] = await tx
      .insert(returnInspections)
      .values({
        organizationId: ctx.organizationId,
        returnReceiptId: ret.id,
        inspectorUserId: ctx.user.userId,
        approvedRestockQty: parsed.approvedRestockQty,
        quarantinedQty: parsed.quarantinedQty,
        damagedQty: parsed.damagedQty,
        rejectedQty: parsed.rejectedQty,
        restockMovementId: movementId,
        idempotencyKey: parsed.idempotencyKey,
        notes: parsed.notes || null,
      })
      .returning();

    await tx
      .update(returnReceipts)
      .set({
        status:
          parseScaledDecimal(parsed.approvedRestockQty, 4) > BigInt(0) ? "restocked" : "rejected",
      })
      .where(eq(returnReceipts.id, ret.id));

    return saved;
  });

  revalidateWarehousePaths();
  return inspection;
}

export async function assignWarehouseStaff(ctx: FactoryContext, input: unknown) {
  const parsed = assignWarehouseStaffSchema.parse(input);
  const db = getDb();
  const [created] = await db
    .insert(warehouseStaffAssignments)
    .values({
      organizationId: ctx.organizationId,
      warehouseId: parsed.warehouseId,
      userId: parsed.userId,
      employeeId: parsed.employeeId || null,
      staffRole: parsed.staffRole,
      isActive: true,
    })
    .returning();
  revalidateWarehousePaths();
  return created;
}

export async function listFulfillmentOrders(organizationId: string) {
  const db = getDb();
  return db
    .select()
    .from(fulfillmentOrders)
    .where(eq(fulfillmentOrders.organizationId, organizationId))
    .orderBy(desc(fulfillmentOrders.createdAt))
    .limit(100);
}

export async function getFulfillmentOrderDetail(organizationId: string, id: string) {
  const db = getDb();
  const [order] = await db
    .select()
    .from(fulfillmentOrders)
    .where(and(eq(fulfillmentOrders.organizationId, organizationId), eq(fulfillmentOrders.id, id)))
    .limit(1);
  if (!order) throw new NotFoundError("Fulfillment order not found.");

  const [lines, pickTasks, packages, inspections, handovers, exceptions] = await Promise.all([
    db
      .select({
        id: fulfillmentOrderLines.id,
        inventoryItemId: fulfillmentOrderLines.inventoryItemId,
        sku: inventoryItems.sku,
        productName: products.name,
        orderedQuantity: fulfillmentOrderLines.orderedQuantity,
        allocatedQuantity: fulfillmentOrderLines.allocatedQuantity,
        pickedQuantity: fulfillmentOrderLines.pickedQuantity,
        packedQuantity: fulfillmentOrderLines.packedQuantity,
        handedOverQuantity: fulfillmentOrderLines.handedOverQuantity,
      })
      .from(fulfillmentOrderLines)
      .innerJoin(inventoryItems, eq(fulfillmentOrderLines.inventoryItemId, inventoryItems.id))
      .innerJoin(products, eq(fulfillmentOrderLines.productId, products.id))
      .where(eq(fulfillmentOrderLines.fulfillmentOrderId, order.id)),
    db
      .select()
      .from(pickingTasks)
      .where(eq(pickingTasks.fulfillmentOrderId, order.id))
      .orderBy(desc(pickingTasks.createdAt)),
    db
      .select()
      .from(fulfillmentPackages)
      .where(eq(fulfillmentPackages.fulfillmentOrderId, order.id)),
    db
      .select()
      .from(fulfillmentInspections)
      .where(eq(fulfillmentInspections.fulfillmentOrderId, order.id)),
    db.select().from(dispatchHandovers).where(eq(dispatchHandovers.fulfillmentOrderId, order.id)),
    db
      .select()
      .from(fulfillmentExceptions)
      .where(eq(fulfillmentExceptions.fulfillmentOrderId, order.id)),
  ]);

  return { order, lines, pickTasks, packages, inspections, handovers, exceptions };
}

export async function exportWarehouseFulfillmentsCsv(organizationId: string): Promise<string> {
  const rows = await listFulfillmentOrders(organizationId);
  const header = [
    "Fulfillment Number",
    "Source Order",
    "Order Type",
    "Priority",
    "Status",
    "Payment Method",
    "COD Amount",
  ].join(",");

  const body = rows.map((r) =>
    [
      sanitizeCsvCell(r.fulfillmentNumber),
      sanitizeCsvCell(r.sourceOrderNumber),
      sanitizeCsvCell(r.orderType),
      sanitizeCsvCell(r.priority),
      sanitizeCsvCell(r.status),
      sanitizeCsvCell(r.paymentMethod),
      sanitizeCsvCell(r.codAmount),
    ].join(",")
  );
  return [header, ...body].join("\n");
}
