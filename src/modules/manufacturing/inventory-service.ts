import "server-only";
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import {
  computeInventoryValue,
  computeMovingWeightedAverageCost,
  computePhysicalOnHand,
  computeSuggestedReorderQty,
  convertQuantityToBase,
} from "@/modules/manufacturing/inventory-math";
import { sanitizeCsvCell } from "@/modules/manufacturing/product-math";
import {
  buildSequenceCode,
  formatScaledDecimal,
  parseScaledDecimal,
} from "@/modules/manufacturing/purchase-math";
import { recordSecurityEvent } from "@/server/auth/audit";
import { getDb } from "@/server/db/client";
import {
  damageWastageRecords,
  goodsReceiptLines,
  goodsReceipts,
  inventoryAlerts,
  inventoryBalances,
  inventoryBatches,
  inventoryItems,
  inventoryMovements,
  measurementUnits,
  products,
  purchaseOrderLines,
  purchaseOrders,
  stockAdjustmentLines,
  stockAdjustments,
  stockCountLines,
  stockCountSessions,
  stockReservations,
  stockTransferLines,
  stockTransfers,
  storageLocations,
  warehouses,
  type InventoryMovementType,
  type StockTransferStatus,
} from "@/server/db/schema";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import {
  createInventoryItemSchema,
  createStockAdjustmentSchema,
  createStockCountSchema,
  createStockTransferSchema,
  createStorageLocationSchema,
  createWarehouseSchema,
  decideStockAdjustmentSchema,
  postGrnToInventorySchema,
  postStockMovementSchema,
  recordDamageSchema,
  releaseReservationSchema,
  reserveStockSchema,
  reverseMovementSchema,
  transitionTransferSchema,
  updateWarehouseSchema,
  writeOffDamageSchema,
} from "@/validations/inventory";

type DbTx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

async function reserveInventorySequence(
  tx: DbTx,
  organizationId: string,
  column:
    | "next_warehouse_seq"
    | "next_batch_seq"
    | "next_movement_seq"
    | "next_transfer_seq"
    | "next_adjustment_seq"
    | "next_count_seq"
    | "next_damage_seq"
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

function revalidateInventoryPaths() {
  revalidatePath("/factory/inventory");
  revalidatePath("/factory/inventory/items");
  revalidatePath("/factory/inventory/warehouses");
  revalidatePath("/factory/inventory/batches");
  revalidatePath("/factory/inventory/ledger");
  revalidatePath("/factory/inventory/transfers");
  revalidatePath("/factory/inventory/counts");
  revalidatePath("/factory/inventory/adjustments");
  revalidatePath("/factory/inventory/damage");
  revalidatePath("/factory/inventory/alerts");
  revalidatePath("/factory/inventory/valuation");
  revalidatePath("/factory/inventory/reports");
  revalidatePath("/factory/purchase/receipts");
}

async function lockOrCreateBalanceRow(
  tx: DbTx,
  params: {
    organizationId: string;
    inventoryItemId: string;
    warehouseId: string;
    locationId?: string | null;
    batchId?: string | null;
  }
) {
  const whereClause = and(
    eq(inventoryBalances.organizationId, params.organizationId),
    eq(inventoryBalances.inventoryItemId, params.inventoryItemId),
    eq(inventoryBalances.warehouseId, params.warehouseId),
    params.batchId
      ? eq(inventoryBalances.batchId, params.batchId)
      : sql`${inventoryBalances.batchId} IS NULL`
  );

  const locked = await tx.execute<{
    id: string;
    available_quantity: string;
    reserved_quantity: string;
    committed_quantity: string;
    quarantined_quantity: string;
    damaged_quantity: string;
    in_transit_quantity: string;
  }>(sql`
    SELECT id, available_quantity, reserved_quantity, committed_quantity,
           quarantined_quantity, damaged_quantity, in_transit_quantity
    FROM manufacturing.inventory_balances
    WHERE organization_id = ${params.organizationId}
      AND inventory_item_id = ${params.inventoryItemId}
      AND warehouse_id = ${params.warehouseId}
      AND (${params.batchId ? sql`batch_id = ${params.batchId}` : sql`batch_id IS NULL`})
    FOR UPDATE
  `);

  if (locked.rows[0]) {
    return locked.rows[0];
  }

  const [created] = await tx
    .insert(inventoryBalances)
    .values({
      organizationId: params.organizationId,
      inventoryItemId: params.inventoryItemId,
      warehouseId: params.warehouseId,
      locationId: params.locationId || null,
      batchId: params.batchId || null,
    })
    .returning();

  void whereClause;

  return {
    id: created.id,
    available_quantity: created.availableQuantity,
    reserved_quantity: created.reservedQuantity,
    committed_quantity: created.committedQuantity,
    quarantined_quantity: created.quarantinedQuantity,
    damaged_quantity: created.damagedQuantity,
    in_transit_quantity: created.inTransitQuantity,
  };
}

async function syncItemAlertsTx(
  tx: DbTx,
  organizationId: string,
  inventoryItemId: string,
  warehouseId: string
) {
  const [item] = await tx
    .select({
      id: inventoryItems.id,
      sku: inventoryItems.sku,
      reorderLevel: inventoryItems.reorderLevel,
      minStockLevel: inventoryItems.minStockLevel,
      maxStockLevel: inventoryItems.maxStockLevel,
    })
    .from(inventoryItems)
    .where(eq(inventoryItems.id, inventoryItemId))
    .limit(1);

  if (!item) return;

  const balRows = await tx
    .select({ availableQuantity: inventoryBalances.availableQuantity })
    .from(inventoryBalances)
    .where(
      and(
        eq(inventoryBalances.organizationId, organizationId),
        eq(inventoryBalances.inventoryItemId, inventoryItemId)
      )
    );

  let totalAvail4 = BigInt(0);
  for (const b of balRows) {
    totalAvail4 += parseScaledDecimal(b.availableQuantity, 4);
  }
  const totalAvailStr = formatScaledDecimal(totalAvail4, 4);
  const reorder4 = parseScaledDecimal(item.reorderLevel, 4);

  if (totalAvail4 <= BigInt(0)) {
    const alertKey = `out_of_stock:${item.id}`;
    const existing = await tx
      .select({ id: inventoryAlerts.id })
      .from(inventoryAlerts)
      .where(
        and(
          eq(inventoryAlerts.organizationId, organizationId),
          eq(inventoryAlerts.alertKey, alertKey),
          eq(inventoryAlerts.status, "open")
        )
      )
      .limit(1);
    if (existing.length === 0) {
      await tx.insert(inventoryAlerts).values({
        organizationId,
        inventoryItemId: item.id,
        warehouseId,
        alertType: "out_of_stock",
        alertKey,
        message: `SKU ${item.sku} is out of stock (0 available).`,
        suggestedReorderQty: computeSuggestedReorderQty({
          available: totalAvailStr,
          reorderLevel: item.reorderLevel,
          minStockLevel: item.minStockLevel,
          maxStockLevel: item.maxStockLevel,
        }),
        status: "open",
      });
    }
  } else if (reorder4 > BigInt(0) && totalAvail4 <= reorder4) {
    const alertKey = `low_stock:${item.id}`;
    const existing = await tx
      .select({ id: inventoryAlerts.id })
      .from(inventoryAlerts)
      .where(
        and(
          eq(inventoryAlerts.organizationId, organizationId),
          eq(inventoryAlerts.alertKey, alertKey),
          eq(inventoryAlerts.status, "open")
        )
      )
      .limit(1);
    if (existing.length === 0) {
      await tx.insert(inventoryAlerts).values({
        organizationId,
        inventoryItemId: item.id,
        warehouseId,
        alertType: "low_stock",
        alertKey,
        message: `SKU ${item.sku} is at or below reorder level (${totalAvailStr} <= ${item.reorderLevel}).`,
        suggestedReorderQty: computeSuggestedReorderQty({
          available: totalAvailStr,
          reorderLevel: item.reorderLevel,
          minStockLevel: item.minStockLevel,
          maxStockLevel: item.maxStockLevel,
        }),
        status: "open",
      });
    }
  } else {
    await tx
      .update(inventoryAlerts)
      .set({ status: "resolved", resolvedAt: new Date() })
      .where(
        and(
          eq(inventoryAlerts.organizationId, organizationId),
          eq(inventoryAlerts.inventoryItemId, item.id),
          eq(inventoryAlerts.status, "open")
        )
      );
  }
}

export async function getInventoryDashboardSummary(
  organizationId: string,
  filters?: { warehouseId?: string; itemType?: string }
) {
  const db = getDb();
  const [itemRows, balanceRows, whRows, transferRows, alertRows, recentMovements] =
    await Promise.all([
      db
        .select({
          id: inventoryItems.id,
          sku: inventoryItems.sku,
          productType: products.productType,
          reorderLevel: inventoryItems.reorderLevel,
          minStockLevel: inventoryItems.minStockLevel,
          averageUnitCost: inventoryItems.averageUnitCost,
          estimatedSellingPrice: inventoryItems.estimatedSellingPrice,
          isActive: inventoryItems.isActive,
        })
        .from(inventoryItems)
        .innerJoin(products, eq(inventoryItems.productId, products.id))
        .where(eq(inventoryItems.organizationId, organizationId)),
      db
        .select()
        .from(inventoryBalances)
        .where(eq(inventoryBalances.organizationId, organizationId)),
      db
        .select()
        .from(warehouses)
        .where(eq(warehouses.organizationId, organizationId))
        .orderBy(asc(warehouses.name)),
      db
        .select({ status: stockTransfers.status })
        .from(stockTransfers)
        .where(eq(stockTransfers.organizationId, organizationId)),
      db
        .select({ status: inventoryAlerts.status })
        .from(inventoryAlerts)
        .where(
          and(
            eq(inventoryAlerts.organizationId, organizationId),
            eq(inventoryAlerts.status, "open")
          )
        ),
      db
        .select({
          id: inventoryMovements.id,
          movementReference: inventoryMovements.movementReference,
          movementType: inventoryMovements.movementType,
          baseQuantity: inventoryMovements.baseQuantity,
          movementValue: inventoryMovements.movementValue,
          sku: inventoryItems.sku,
          warehouseName: warehouses.name,
          createdAt: inventoryMovements.createdAt,
        })
        .from(inventoryMovements)
        .innerJoin(inventoryItems, eq(inventoryMovements.inventoryItemId, inventoryItems.id))
        .innerJoin(warehouses, eq(inventoryMovements.warehouseId, warehouses.id))
        .where(eq(inventoryMovements.organizationId, organizationId))
        .orderBy(desc(inventoryMovements.createdAt))
        .limit(10),
    ]);

  const filteredItems = filters?.itemType
    ? itemRows.filter((i) => i.productType === filters.itemType)
    : itemRows;
  const itemMap = new Map(filteredItems.map((i) => [i.id, i]));

  let totalAvailable4 = BigInt(0);
  let totalReserved4 = BigInt(0);
  let totalCommitted4 = BigInt(0);
  let totalDamagedQuarantined4 = BigInt(0);
  let totalCostPaise = BigInt(0);
  let totalSellingPaise = BigInt(0);
  const perItemAvail = new Map<string, bigint>();

  for (const b of balanceRows) {
    if (filters?.warehouseId && b.warehouseId !== filters.warehouseId) continue;
    const item = itemMap.get(b.inventoryItemId);
    if (!item) continue;

    const av4 = parseScaledDecimal(b.availableQuantity, 4);
    const res4 = parseScaledDecimal(b.reservedQuantity, 4);
    const comm4 = parseScaledDecimal(b.committedQuantity, 4);
    const dq4 =
      parseScaledDecimal(b.damagedQuantity, 4) + parseScaledDecimal(b.quarantinedQuantity, 4);

    totalAvailable4 += av4;
    totalReserved4 += res4;
    totalCommitted4 += comm4;
    totalDamagedQuarantined4 += dq4;
    perItemAvail.set(item.id, (perItemAvail.get(item.id) ?? BigInt(0)) + av4);

    const physical4 = av4 + res4 + comm4 + dq4;
    const itemCost = computeInventoryValue(formatScaledDecimal(physical4, 4), item.averageUnitCost);
    totalCostPaise += parseScaledDecimal(itemCost, 2);

    if (item.productType === "finished_good" && item.estimatedSellingPrice) {
      const sellVal = computeInventoryValue(
        formatScaledDecimal(av4 + res4 + comm4, 4),
        item.estimatedSellingPrice
      );
      totalSellingPaise += parseScaledDecimal(sellVal, 2);
    }
  }

  let lowStockCount = 0;
  let outOfStockCount = 0;
  for (const item of filteredItems) {
    const av = perItemAvail.get(item.id) ?? BigInt(0);
    const reorder = parseScaledDecimal(item.reorderLevel, 4);
    if (av <= BigInt(0)) {
      outOfStockCount += 1;
    } else if (reorder > BigInt(0) && av <= reorder) {
      lowStockCount += 1;
    }
  }

  return {
    totalItems: filteredItems.length,
    rawMaterialsCount: itemRows.filter((i) => i.productType === "raw_material").length,
    finishedGoodsCount: itemRows.filter((i) => i.productType === "finished_good").length,
    packagingMaterialsCount: itemRows.filter((i) => i.productType === "packaging_material").length,
    totalAvailableStock: formatScaledDecimal(totalAvailable4, 4),
    totalReservedStock: formatScaledDecimal(totalReserved4, 4),
    totalCommittedStock: formatScaledDecimal(totalCommitted4, 4),
    totalDamagedQuarantinedStock: formatScaledDecimal(totalDamagedQuarantined4, 4),
    lowStockItems: lowStockCount,
    outOfStockItems: outOfStockCount,
    totalPurchaseCostValuation: formatScaledDecimal(totalCostPaise, 2),
    estimatedFinishedGoodsSellingValuation: formatScaledDecimal(totalSellingPaise, 2),
    warehousesCount: whRows.filter((w) => w.status === "active").length,
    pendingTransfersCount: transferRows.filter((t) =>
      ["draft", "submitted", "approved", "dispatched", "in_transit"].includes(t.status)
    ).length,
    openAlertsCount: alertRows.length,
    recentMovements,
    warehouses: whRows,
  };
}

export async function listWarehouses(organizationId: string) {
  const db = getDb();
  const [whs, locs] = await Promise.all([
    db
      .select()
      .from(warehouses)
      .where(eq(warehouses.organizationId, organizationId))
      .orderBy(desc(warehouses.isDefault), asc(warehouses.name)),
    db
      .select()
      .from(storageLocations)
      .where(eq(storageLocations.organizationId, organizationId))
      .orderBy(asc(storageLocations.code)),
  ]);
  return { warehouses: whs, locations: locs };
}

export async function createWarehouse(ctx: FactoryContext, input: unknown) {
  const parsed = createWarehouseSchema.parse(input);
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    if (parsed.isDefault) {
      await tx
        .update(warehouses)
        .set({ isDefault: false })
        .where(eq(warehouses.organizationId, ctx.organizationId));
    }

    const [wh] = await tx
      .insert(warehouses)
      .values({
        organizationId: ctx.organizationId,
        code: parsed.code.toUpperCase(),
        name: parsed.name,
        warehouseType: parsed.warehouseType,
        address: parsed.address || null,
        isDefault: parsed.isDefault,
        createdBy: ctx.user.userId,
      })
      .returning();

    return wh;
  });

  await recordSecurityEvent({
    eventType: "factory.inventory.warehouse.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { warehouseId: created.id, code: created.code },
  });
  revalidateInventoryPaths();
  return created;
}

export async function updateWarehouse(ctx: FactoryContext, input: unknown) {
  const parsed = updateWarehouseSchema.parse(input);
  const db = getDb();

  const [updated] = await db
    .update(warehouses)
    .set({
      ...(parsed.name !== undefined ? { name: parsed.name } : {}),
      ...(parsed.status !== undefined ? { status: parsed.status } : {}),
      ...(parsed.isDefault !== undefined ? { isDefault: parsed.isDefault } : {}),
      updatedAt: new Date(),
    })
    .where(
      and(eq(warehouses.organizationId, ctx.organizationId), eq(warehouses.id, parsed.warehouseId))
    )
    .returning();

  if (!updated) {
    throw new NotFoundError("Warehouse not found.");
  }
  revalidateInventoryPaths();
  return updated;
}

export async function createStorageLocation(ctx: FactoryContext, input: unknown) {
  const parsed = createStorageLocationSchema.parse(input);
  const db = getDb();

  const [wh] = await db
    .select({ id: warehouses.id })
    .from(warehouses)
    .where(
      and(eq(warehouses.organizationId, ctx.organizationId), eq(warehouses.id, parsed.warehouseId))
    )
    .limit(1);
  if (!wh) {
    throw new NotFoundError("Warehouse not found.");
  }

  const [loc] = await db
    .insert(storageLocations)
    .values({
      organizationId: ctx.organizationId,
      warehouseId: parsed.warehouseId,
      code: parsed.code.toUpperCase(),
      name: parsed.name,
      zone: parsed.zone || null,
      rack: parsed.rack || null,
      shelf: parsed.shelf || null,
      bin: parsed.bin || null,
      isQuarantine: parsed.isQuarantine,
      isDamagedZone: parsed.isDamagedZone,
    })
    .returning();

  revalidateInventoryPaths();
  return loc;
}

export async function listInventoryItems(
  organizationId: string,
  filters?: { search?: string; productType?: string }
) {
  const db = getDb();
  const conditions = [eq(inventoryItems.organizationId, organizationId)];
  if (filters?.productType && filters.productType !== "all") {
    conditions.push(
      eq(products.productType, filters.productType as typeof products.productType._.data)
    );
  }
  if (filters?.search?.trim()) {
    const q = `%${filters.search.trim()}%`;
    conditions.push(or(ilike(inventoryItems.sku, q), ilike(products.name, q))!);
  }

  const [items, balances] = await Promise.all([
    db
      .select({
        id: inventoryItems.id,
        sku: inventoryItems.sku,
        productId: inventoryItems.productId,
        productName: products.name,
        productType: products.productType,
        baseUnitId: inventoryItems.baseUnitId,
        baseUnitCode: measurementUnits.code,
        reorderLevel: inventoryItems.reorderLevel,
        minStockLevel: inventoryItems.minStockLevel,
        maxStockLevel: inventoryItems.maxStockLevel,
        averageUnitCost: inventoryItems.averageUnitCost,
        estimatedSellingPrice: inventoryItems.estimatedSellingPrice,
        batchTracked: inventoryItems.batchTracked,
        expiryTracked: inventoryItems.expiryTracked,
        isActive: inventoryItems.isActive,
      })
      .from(inventoryItems)
      .innerJoin(products, eq(inventoryItems.productId, products.id))
      .innerJoin(measurementUnits, eq(inventoryItems.baseUnitId, measurementUnits.id))
      .where(and(...conditions))
      .orderBy(asc(products.name))
      .limit(200),
    db.select().from(inventoryBalances).where(eq(inventoryBalances.organizationId, organizationId)),
  ]);

  const totalsByItem = new Map<
    string,
    {
      available: bigint;
      reserved: bigint;
      committed: bigint;
      quarantined: bigint;
      damaged: bigint;
      inTransit: bigint;
    }
  >();

  for (const b of balances) {
    const curr = totalsByItem.get(b.inventoryItemId) ?? {
      available: BigInt(0),
      reserved: BigInt(0),
      committed: BigInt(0),
      quarantined: BigInt(0),
      damaged: BigInt(0),
      inTransit: BigInt(0),
    };
    curr.available += parseScaledDecimal(b.availableQuantity, 4);
    curr.reserved += parseScaledDecimal(b.reservedQuantity, 4);
    curr.committed += parseScaledDecimal(b.committedQuantity, 4);
    curr.quarantined += parseScaledDecimal(b.quarantinedQuantity, 4);
    curr.damaged += parseScaledDecimal(b.damagedQuantity, 4);
    curr.inTransit += parseScaledDecimal(b.inTransitQuantity, 4);
    totalsByItem.set(b.inventoryItemId, curr);
  }

  return items.map((item) => {
    const t = totalsByItem.get(item.id);
    const available = formatScaledDecimal(t?.available ?? BigInt(0), 4);
    const reserved = formatScaledDecimal(t?.reserved ?? BigInt(0), 4);
    const committed = formatScaledDecimal(t?.committed ?? BigInt(0), 4);
    const quarantined = formatScaledDecimal(t?.quarantined ?? BigInt(0), 4);
    const damaged = formatScaledDecimal(t?.damaged ?? BigInt(0), 4);
    const inTransit = formatScaledDecimal(t?.inTransit ?? BigInt(0), 4);
    const physicalOnHand = computePhysicalOnHand({
      available,
      reserved,
      committed,
      quarantined,
      damaged,
    });
    return {
      ...item,
      availableQuantity: available,
      reservedQuantity: reserved,
      committedQuantity: committed,
      quarantinedQuantity: quarantined,
      damagedQuantity: damaged,
      inTransitQuantity: inTransit,
      physicalOnHand,
      totalCostValue: computeInventoryValue(physicalOnHand, item.averageUnitCost),
    };
  });
}

export async function getInventoryItemDetail(organizationId: string, itemId: string) {
  const db = getDb();
  const [item] = await db
    .select({
      id: inventoryItems.id,
      sku: inventoryItems.sku,
      productId: inventoryItems.productId,
      productName: products.name,
      productType: products.productType,
      baseUnitId: inventoryItems.baseUnitId,
      baseUnitCode: measurementUnits.code,
      reorderLevel: inventoryItems.reorderLevel,
      minStockLevel: inventoryItems.minStockLevel,
      maxStockLevel: inventoryItems.maxStockLevel,
      averageUnitCost: inventoryItems.averageUnitCost,
      lastPurchaseCost: inventoryItems.lastPurchaseCost,
      estimatedSellingPrice: inventoryItems.estimatedSellingPrice,
      batchTracked: inventoryItems.batchTracked,
      expiryTracked: inventoryItems.expiryTracked,
      isActive: inventoryItems.isActive,
    })
    .from(inventoryItems)
    .innerJoin(products, eq(inventoryItems.productId, products.id))
    .innerJoin(measurementUnits, eq(inventoryItems.baseUnitId, measurementUnits.id))
    .where(and(eq(inventoryItems.organizationId, organizationId), eq(inventoryItems.id, itemId)))
    .limit(1);

  if (!item) {
    throw new NotFoundError("Inventory item not found.");
  }

  const [balances, batches, movements, alerts] = await Promise.all([
    db
      .select({
        id: inventoryBalances.id,
        warehouseId: inventoryBalances.warehouseId,
        warehouseName: warehouses.name,
        availableQuantity: inventoryBalances.availableQuantity,
        reservedQuantity: inventoryBalances.reservedQuantity,
        committedQuantity: inventoryBalances.committedQuantity,
        quarantinedQuantity: inventoryBalances.quarantinedQuantity,
        damagedQuantity: inventoryBalances.damagedQuantity,
        inTransitQuantity: inventoryBalances.inTransitQuantity,
      })
      .from(inventoryBalances)
      .innerJoin(warehouses, eq(inventoryBalances.warehouseId, warehouses.id))
      .where(eq(inventoryBalances.inventoryItemId, itemId)),
    db
      .select()
      .from(inventoryBatches)
      .where(eq(inventoryBatches.inventoryItemId, itemId))
      .orderBy(desc(inventoryBatches.createdAt)),
    db
      .select({
        id: inventoryMovements.id,
        movementReference: inventoryMovements.movementReference,
        movementType: inventoryMovements.movementType,
        baseQuantity: inventoryMovements.baseQuantity,
        previousBalance: inventoryMovements.previousBalance,
        resultingBalance: inventoryMovements.resultingBalance,
        unitCost: inventoryMovements.unitCost,
        movementValue: inventoryMovements.movementValue,
        sourceModule: inventoryMovements.sourceModule,
        reason: inventoryMovements.reason,
        createdAt: inventoryMovements.createdAt,
      })
      .from(inventoryMovements)
      .where(eq(inventoryMovements.inventoryItemId, itemId))
      .orderBy(desc(inventoryMovements.createdAt))
      .limit(50),
    db
      .select()
      .from(inventoryAlerts)
      .where(eq(inventoryAlerts.inventoryItemId, itemId))
      .orderBy(desc(inventoryAlerts.createdAt)),
  ]);

  return { item, balances, batches, movements, alerts };
}

export async function createInventoryItem(ctx: FactoryContext, input: unknown) {
  const parsed = createInventoryItemSchema.parse(input);
  const db = getDb();

  const [created] = await db
    .insert(inventoryItems)
    .values({
      organizationId: ctx.organizationId,
      productId: parsed.productId,
      variantId: parsed.variantId || null,
      sku: parsed.sku.toUpperCase(),
      baseUnitId: parsed.baseUnitId,
      purchaseUnitId: parsed.purchaseUnitId || null,
      sellingUnitId: parsed.sellingUnitId || null,
      defaultWarehouseId: parsed.defaultWarehouseId || null,
      defaultLocationId: parsed.defaultLocationId || null,
      minStockLevel: parsed.minStockLevel,
      reorderLevel: parsed.reorderLevel,
      maxStockLevel: parsed.maxStockLevel || null,
      batchTracked: parsed.batchTracked,
      expiryTracked: parsed.expiryTracked,
      estimatedSellingPrice: parsed.estimatedSellingPrice || null,
      allowNegativeStock: parsed.allowNegativeStock,
    })
    .returning();

  await recordSecurityEvent({
    eventType: "factory.inventory.item.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { inventoryItemId: created.id, sku: created.sku },
  });
  revalidateInventoryPaths();
  return created;
}

const INWARD_MOVEMENT_TYPES = new Set<InventoryMovementType>([
  "opening_stock",
  "purchase_receipt",
  "stock_inward",
  "transfer_inward",
  "customer_return",
]);

const OUTWARD_MOVEMENT_TYPES = new Set<InventoryMovementType>([
  "purchase_return",
  "stock_outward",
  "transfer_outward",
  "wastage",
]);

export async function postStockMovement(ctx: FactoryContext, input: unknown) {
  const parsed = postStockMovementSchema.parse(input);
  const db = getDb();

  const baseQtyStr = convertQuantityToBase(parsed.quantity, parsed.conversionFactorToBase);
  const baseQty4 = parseScaledDecimal(baseQtyStr, 4);

  const created = await db.transaction(async (tx) => {
    if (parsed.idempotencyKey) {
      const existing = await tx
        .select()
        .from(inventoryMovements)
        .where(
          and(
            eq(inventoryMovements.organizationId, ctx.organizationId),
            eq(inventoryMovements.idempotencyKey, parsed.idempotencyKey)
          )
        )
        .limit(1);
      if (existing[0]) {
        return existing[0];
      }
    }

    const [item] = await tx
      .select()
      .from(inventoryItems)
      .where(
        and(
          eq(inventoryItems.organizationId, ctx.organizationId),
          eq(inventoryItems.id, parsed.inventoryItemId)
        )
      )
      .limit(1);
    if (!item) {
      throw new NotFoundError("Inventory item not found.");
    }

    const [wh] = await tx
      .select()
      .from(warehouses)
      .where(
        and(
          eq(warehouses.organizationId, ctx.organizationId),
          eq(warehouses.id, parsed.warehouseId)
        )
      )
      .limit(1);
    if (!wh || wh.status !== "active") {
      throw new ValidationError("Target warehouse must be active and belong to this organization.");
    }

    let resolvedBatchId = parsed.batchId || null;
    if (INWARD_MOVEMENT_TYPES.has(parsed.movementType) && item.batchTracked && !resolvedBatchId) {
      const batchSeq = await reserveInventorySequence(tx, ctx.organizationId, "next_batch_seq");
      const [batch] = await tx
        .insert(inventoryBatches)
        .values({
          organizationId: ctx.organizationId,
          inventoryItemId: item.id,
          warehouseId: wh.id,
          locationId: parsed.locationId || null,
          internalBatchNumber: buildSequenceCode("BATCH", batchSeq),
          supplierBatchNumber: parsed.supplierBatchNumber || null,
          receivingDate: new Date().toISOString().slice(0, 10),
          expiryDate: parsed.expiryDate || null,
          originalQuantity: baseQtyStr,
          remainingQuantity: baseQtyStr,
          unitCost: parsed.unitCost,
          qualityStatus: "available",
        })
        .returning();
      resolvedBatchId = batch.id;
    }

    const bal = await lockOrCreateBalanceRow(tx, {
      organizationId: ctx.organizationId,
      inventoryItemId: item.id,
      warehouseId: wh.id,
      locationId: parsed.locationId,
      batchId: resolvedBatchId,
    });

    const prevAvail4 = parseScaledDecimal(bal.available_quantity, 4);
    let nextAvail4 = prevAvail4;

    if (INWARD_MOVEMENT_TYPES.has(parsed.movementType)) {
      nextAvail4 = prevAvail4 + baseQty4;

      // Update moving weighted-average cost on inward receipt with unitCost >= 0
      const allOrgBalances = await tx
        .select({
          availableQuantity: inventoryBalances.availableQuantity,
          reservedQuantity: inventoryBalances.reservedQuantity,
          committedQuantity: inventoryBalances.committedQuantity,
        })
        .from(inventoryBalances)
        .where(
          and(
            eq(inventoryBalances.organizationId, ctx.organizationId),
            eq(inventoryBalances.inventoryItemId, item.id)
          )
        );
      let existingTotal4 = BigInt(0);
      for (const row of allOrgBalances) {
        existingTotal4 +=
          parseScaledDecimal(row.availableQuantity, 4) +
          parseScaledDecimal(row.reservedQuantity, 4) +
          parseScaledDecimal(row.committedQuantity, 4);
      }

      const wac = computeMovingWeightedAverageCost({
        existingQty: formatScaledDecimal(existingTotal4, 4),
        existingAvgCost: item.averageUnitCost,
        incomingQty: baseQtyStr,
        incomingUnitCost: parsed.unitCost,
      });

      await tx
        .update(inventoryItems)
        .set({
          averageUnitCost: wac.newAverageUnitCost,
          lastPurchaseCost: parsed.unitCost,
          updatedAt: new Date(),
        })
        .where(eq(inventoryItems.id, item.id));
    } else if (OUTWARD_MOVEMENT_TYPES.has(parsed.movementType)) {
      if (prevAvail4 < baseQty4 && !item.allowNegativeStock) {
        throw new ConflictError(
          `Insufficient available stock for ${item.sku}. Available: ${bal.available_quantity}, Requested: ${baseQtyStr}.`
        );
      }
      nextAvail4 = prevAvail4 - baseQty4;
    } else {
      throw new ValidationError(`Use dedicated workflow endpoint for '${parsed.movementType}'.`);
    }

    await tx
      .update(inventoryBalances)
      .set({
        availableQuantity: formatScaledDecimal(nextAvail4, 4),
        updatedAt: new Date(),
      })
      .where(eq(inventoryBalances.id, bal.id));

    const movSeq = await reserveInventorySequence(tx, ctx.organizationId, "next_movement_seq");
    const movementValue = computeInventoryValue(baseQtyStr, parsed.unitCost);

    const [mov] = await tx
      .insert(inventoryMovements)
      .values({
        organizationId: ctx.organizationId,
        movementReference: buildSequenceCode("MOV", movSeq),
        inventoryItemId: item.id,
        warehouseId: wh.id,
        locationId: parsed.locationId || null,
        batchId: resolvedBatchId,
        movementType: parsed.movementType,
        quantity: parsed.quantity,
        unitId: parsed.unitId,
        baseQuantity: baseQtyStr,
        previousBalance: formatScaledDecimal(prevAvail4, 4),
        resultingBalance: formatScaledDecimal(nextAvail4, 4),
        unitCost: parsed.unitCost,
        movementValue,
        sourceModule: parsed.sourceModule,
        sourceRecordId: parsed.sourceRecordId || null,
        reason: parsed.reason || null,
        notes: parsed.notes || null,
        idempotencyKey: parsed.idempotencyKey || null,
        createdBy: ctx.user.userId,
      })
      .returning();

    await syncItemAlertsTx(tx, ctx.organizationId, item.id, wh.id);
    return mov;
  });

  await recordSecurityEvent({
    eventType: "factory.inventory.movement.posted",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { movementId: created.id, movementType: created.movementType },
  });
  revalidateInventoryPaths();
  return created;
}

export async function postGrnToInventory(ctx: FactoryContext, input: unknown) {
  const parsed = postGrnToInventorySchema.parse(input);
  const db = getDb();

  const result = await db.transaction(async (tx) => {
    const lockedGrn = await tx.execute<{
      id: string;
      grn_number: string;
      purchase_order_id: string;
      supplier_id: string;
      receipt_date: string;
      status: string;
      inventory_posting_status: string;
    }>(sql`
      SELECT id, grn_number, purchase_order_id, supplier_id, receipt_date, status, inventory_posting_status
      FROM manufacturing.goods_receipts
      WHERE organization_id = ${ctx.organizationId}
        AND id = ${parsed.goodsReceiptId}
      FOR UPDATE
    `);

    const grn = lockedGrn.rows[0];
    if (!grn) {
      throw new NotFoundError("Goods Receipt Note not found.");
    }
    if (grn.status === "draft" || grn.status === "cancelled" || grn.status === "rejected") {
      throw new ValidationError(`Cannot post GRN in '${grn.status}' status to inventory.`);
    }
    if (grn.inventory_posting_status === "posted") {
      return { alreadyPosted: true, grnId: grn.id, movementsCreated: 0 };
    }

    const grnLines = await tx
      .select({
        id: goodsReceiptLines.id,
        productId: goodsReceiptLines.productId,
        variantId: goodsReceiptLines.variantId,
        unitId: goodsReceiptLines.unitId,
        conversionToBase: goodsReceiptLines.conversionToBase,
        acceptedQuantity: goodsReceiptLines.acceptedQuantity,
        batchNumber: goodsReceiptLines.batchNumber,
        poUnitPrice: purchaseOrderLines.unitPrice,
      })
      .from(goodsReceiptLines)
      .innerJoin(
        purchaseOrderLines,
        eq(goodsReceiptLines.purchaseOrderLineId, purchaseOrderLines.id)
      )
      .where(eq(goodsReceiptLines.goodsReceiptId, grn.id));

    let movementsCreated = 0;

    for (const line of grnLines) {
      const acc4 = parseScaledDecimal(line.acceptedQuantity, 4);
      if (acc4 <= BigInt(0)) continue; // Rejected quantities never increase available inventory

      let [item] = await tx
        .select()
        .from(inventoryItems)
        .where(
          and(
            eq(inventoryItems.organizationId, ctx.organizationId),
            eq(inventoryItems.productId, line.productId)
          )
        )
        .limit(1);

      if (!item) {
        const [prod] = await tx
          .select()
          .from(products)
          .where(eq(products.id, line.productId))
          .limit(1);
        if (!prod) continue;
        const [insertedItem] = await tx
          .insert(inventoryItems)
          .values({
            organizationId: ctx.organizationId,
            productId: prod.id,
            variantId: line.variantId,
            sku: prod.productCode,
            baseUnitId: prod.baseUnitId,
            purchaseUnitId: line.unitId,
            defaultWarehouseId: parsed.warehouseId,
            batchTracked: prod.batchTracked,
            expiryTracked: prod.expiryTracked,
          })
          .returning();
        item = insertedItem;
      }

      const baseQtyStr = convertQuantityToBase(line.acceptedQuantity, line.conversionToBase);
      const baseQty4 = parseScaledDecimal(baseQtyStr, 4);
      const conv6 = parseScaledDecimal(line.conversionToBase, 6);
      const poPrice4 = parseScaledDecimal(line.poUnitPrice, 4);
      // Base unit cost = poUnitPrice / conversionToBase
      const baseUnitCost4 =
        conv6 > BigInt(0) ? (poPrice4 * BigInt(1000000) + conv6 / BigInt(2)) / conv6 : poPrice4;
      const baseUnitCostStr = formatScaledDecimal(baseUnitCost4, 4);

      const batchSeq = await reserveInventorySequence(tx, ctx.organizationId, "next_batch_seq");
      const [batch] = await tx
        .insert(inventoryBatches)
        .values({
          organizationId: ctx.organizationId,
          inventoryItemId: item.id,
          warehouseId: parsed.warehouseId,
          internalBatchNumber: buildSequenceCode("BATCH", batchSeq),
          supplierBatchNumber: line.batchNumber,
          supplierId: grn.supplier_id,
          receivingDate: grn.receipt_date,
          originalQuantity: baseQtyStr,
          remainingQuantity: baseQtyStr,
          unitCost: baseUnitCostStr,
          qualityStatus: "available",
        })
        .returning();

      const bal = await lockOrCreateBalanceRow(tx, {
        organizationId: ctx.organizationId,
        inventoryItemId: item.id,
        warehouseId: parsed.warehouseId,
        batchId: batch.id,
      });

      const prevAvail4 = parseScaledDecimal(bal.available_quantity, 4);
      const nextAvail4 = prevAvail4 + baseQty4;

      const allOrgBalances = await tx
        .select({
          availableQuantity: inventoryBalances.availableQuantity,
          reservedQuantity: inventoryBalances.reservedQuantity,
          committedQuantity: inventoryBalances.committedQuantity,
        })
        .from(inventoryBalances)
        .where(
          and(
            eq(inventoryBalances.organizationId, ctx.organizationId),
            eq(inventoryBalances.inventoryItemId, item.id)
          )
        );
      let existingTotal4 = BigInt(0);
      for (const b of allOrgBalances) {
        existingTotal4 +=
          parseScaledDecimal(b.availableQuantity, 4) +
          parseScaledDecimal(b.reservedQuantity, 4) +
          parseScaledDecimal(b.committedQuantity, 4);
      }

      const wac = computeMovingWeightedAverageCost({
        existingQty: formatScaledDecimal(existingTotal4, 4),
        existingAvgCost: item.averageUnitCost,
        incomingQty: baseQtyStr,
        incomingUnitCost: baseUnitCostStr,
      });

      await tx
        .update(inventoryItems)
        .set({
          averageUnitCost: wac.newAverageUnitCost,
          lastPurchaseCost: baseUnitCostStr,
          updatedAt: new Date(),
        })
        .where(eq(inventoryItems.id, item.id));

      await tx
        .update(inventoryBalances)
        .set({
          availableQuantity: formatScaledDecimal(nextAvail4, 4),
          updatedAt: new Date(),
        })
        .where(eq(inventoryBalances.id, bal.id));

      const movSeq = await reserveInventorySequence(tx, ctx.organizationId, "next_movement_seq");
      await tx.insert(inventoryMovements).values({
        organizationId: ctx.organizationId,
        movementReference: buildSequenceCode("MOV", movSeq),
        inventoryItemId: item.id,
        warehouseId: parsed.warehouseId,
        batchId: batch.id,
        movementType: "purchase_receipt",
        quantity: line.acceptedQuantity,
        unitId: line.unitId,
        baseQuantity: baseQtyStr,
        previousBalance: formatScaledDecimal(prevAvail4, 4),
        resultingBalance: formatScaledDecimal(nextAvail4, 4),
        unitCost: baseUnitCostStr,
        movementValue: computeInventoryValue(baseQtyStr, baseUnitCostStr),
        sourceModule: "purchase_grn",
        sourceRecordId: grn.id,
        reason: `GRN ${grn.grn_number} accepted receipt`,
        idempotencyKey: `grn:${grn.id}:line:${line.id}`,
        createdBy: ctx.user.userId,
      });

      await syncItemAlertsTx(tx, ctx.organizationId, item.id, parsed.warehouseId);
      movementsCreated += 1;
    }

    await tx
      .update(goodsReceipts)
      .set({ inventoryPostingStatus: "posted", updatedAt: new Date() })
      .where(eq(goodsReceipts.id, grn.id));

    return { alreadyPosted: false, grnId: grn.id, movementsCreated };
  });

  await recordSecurityEvent({
    eventType: "factory.inventory.grn_posted",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: result,
  });
  revalidateInventoryPaths();
  return result;
}

export async function reserveStock(ctx: FactoryContext, input: unknown) {
  const parsed = reserveStockSchema.parse(input);
  const db = getDb();
  const qty4 = parseScaledDecimal(parsed.quantity, 4);

  const created = await db.transaction(async (tx) => {
    const [item] = await tx
      .select()
      .from(inventoryItems)
      .where(
        and(
          eq(inventoryItems.organizationId, ctx.organizationId),
          eq(inventoryItems.id, parsed.inventoryItemId)
        )
      )
      .limit(1);
    if (!item) {
      throw new NotFoundError("Inventory item not found.");
    }

    const bal = await lockOrCreateBalanceRow(tx, {
      organizationId: ctx.organizationId,
      inventoryItemId: item.id,
      warehouseId: parsed.warehouseId,
      batchId: parsed.batchId,
    });

    const avail4 = parseScaledDecimal(bal.available_quantity, 4);
    const res4 = parseScaledDecimal(bal.reserved_quantity, 4);
    if (avail4 < qty4) {
      throw new ConflictError(
        `Insufficient available stock to reserve. Available: ${bal.available_quantity}, Requested: ${parsed.quantity}.`
      );
    }

    const nextAvailStr = formatScaledDecimal(avail4 - qty4, 4);
    const nextResStr = formatScaledDecimal(res4 + qty4, 4);

    await tx
      .update(inventoryBalances)
      .set({
        availableQuantity: nextAvailStr,
        reservedQuantity: nextResStr,
        updatedAt: new Date(),
      })
      .where(eq(inventoryBalances.id, bal.id));

    const [reservation] = await tx
      .insert(stockReservations)
      .values({
        organizationId: ctx.organizationId,
        inventoryItemId: item.id,
        warehouseId: parsed.warehouseId,
        batchId: parsed.batchId || null,
        sourceModule: parsed.sourceModule,
        sourceRecordId: parsed.sourceRecordId,
        quantity: parsed.quantity,
        status: "active",
        createdBy: ctx.user.userId,
      })
      .returning();

    const movSeq = await reserveInventorySequence(tx, ctx.organizationId, "next_movement_seq");
    await tx.insert(inventoryMovements).values({
      organizationId: ctx.organizationId,
      movementReference: buildSequenceCode("MOV", movSeq),
      inventoryItemId: item.id,
      warehouseId: parsed.warehouseId,
      batchId: parsed.batchId || null,
      movementType: "reservation",
      quantity: parsed.quantity,
      unitId: item.baseUnitId,
      baseQuantity: parsed.quantity,
      previousBalance: bal.available_quantity,
      resultingBalance: nextAvailStr,
      unitCost: item.averageUnitCost,
      movementValue: computeInventoryValue(parsed.quantity, item.averageUnitCost),
      sourceModule: parsed.sourceModule,
      sourceRecordId: parsed.sourceRecordId,
      reason: "Stock reservation",
      idempotencyKey: parsed.idempotencyKey || null,
      createdBy: ctx.user.userId,
    });

    return reservation;
  });

  revalidateInventoryPaths();
  return created;
}

export async function releaseReservation(ctx: FactoryContext, input: unknown) {
  const parsed = releaseReservationSchema.parse(input);
  const db = getDb();

  const updated = await db.transaction(async (tx) => {
    const [resRow] = await tx
      .select()
      .from(stockReservations)
      .where(
        and(
          eq(stockReservations.organizationId, ctx.organizationId),
          eq(stockReservations.id, parsed.reservationId)
        )
      )
      .limit(1);

    if (!resRow) {
      throw new NotFoundError("Reservation not found.");
    }
    if (resRow.status !== "active") {
      throw new ValidationError(`Reservation is already '${resRow.status}'.`);
    }

    const [item] = await tx
      .select()
      .from(inventoryItems)
      .where(eq(inventoryItems.id, resRow.inventoryItemId))
      .limit(1);
    if (!item) throw new NotFoundError("Inventory item not found.");

    const bal = await lockOrCreateBalanceRow(tx, {
      organizationId: ctx.organizationId,
      inventoryItemId: resRow.inventoryItemId,
      warehouseId: resRow.warehouseId,
      batchId: resRow.batchId,
    });

    const qty4 = parseScaledDecimal(resRow.quantity, 4);
    const avail4 = parseScaledDecimal(bal.available_quantity, 4);
    const reserved4 = parseScaledDecimal(bal.reserved_quantity, 4);

    if (reserved4 < qty4) {
      throw new ConflictError("Reserved balance inconsistency detected.");
    }

    const nextAvailStr = formatScaledDecimal(avail4 + qty4, 4);
    await tx
      .update(inventoryBalances)
      .set({
        availableQuantity: nextAvailStr,
        reservedQuantity: formatScaledDecimal(reserved4 - qty4, 4),
        updatedAt: new Date(),
      })
      .where(eq(inventoryBalances.id, bal.id));

    const [released] = await tx
      .update(stockReservations)
      .set({ status: "released", updatedAt: new Date() })
      .where(eq(stockReservations.id, resRow.id))
      .returning();

    const movSeq = await reserveInventorySequence(tx, ctx.organizationId, "next_movement_seq");
    await tx.insert(inventoryMovements).values({
      organizationId: ctx.organizationId,
      movementReference: buildSequenceCode("MOV", movSeq),
      inventoryItemId: resRow.inventoryItemId,
      warehouseId: resRow.warehouseId,
      batchId: resRow.batchId,
      movementType: "reservation_release",
      quantity: resRow.quantity,
      unitId: item.baseUnitId,
      baseQuantity: resRow.quantity,
      previousBalance: bal.available_quantity,
      resultingBalance: nextAvailStr,
      unitCost: item.averageUnitCost,
      movementValue: computeInventoryValue(resRow.quantity, item.averageUnitCost),
      sourceModule: resRow.sourceModule,
      sourceRecordId: resRow.sourceRecordId,
      reason: "Reservation released",
      idempotencyKey: parsed.idempotencyKey || null,
      createdBy: ctx.user.userId,
    });

    return released;
  });

  revalidateInventoryPaths();
  return updated;
}

export async function createStockTransfer(ctx: FactoryContext, input: unknown) {
  const parsed = createStockTransferSchema.parse(input);
  if (parsed.fromWarehouseId === parsed.toWarehouseId) {
    throw new ValidationError("Source and destination warehouses must be different.");
  }
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const whs = await tx
      .select()
      .from(warehouses)
      .where(eq(warehouses.organizationId, ctx.organizationId));
    const whIds = new Set(whs.map((w) => w.id));
    if (!whIds.has(parsed.fromWarehouseId) || !whIds.has(parsed.toWarehouseId)) {
      throw new ValidationError("Both warehouses must belong to this organization.");
    }

    const seq = await reserveInventorySequence(tx, ctx.organizationId, "next_transfer_seq");
    const [transfer] = await tx
      .insert(stockTransfers)
      .values({
        organizationId: ctx.organizationId,
        transferNumber: buildSequenceCode("TRF", seq),
        fromWarehouseId: parsed.fromWarehouseId,
        toWarehouseId: parsed.toWarehouseId,
        status: "draft",
        notes: parsed.notes || null,
        createdBy: ctx.user.userId,
      })
      .returning();

    await tx.insert(stockTransferLines).values(
      parsed.lines.map((l) => ({
        organizationId: ctx.organizationId,
        stockTransferId: transfer.id,
        inventoryItemId: l.inventoryItemId,
        batchId: l.batchId || null,
        requestedQuantity: l.requestedQuantity,
      }))
    );

    return transfer;
  });

  revalidateInventoryPaths();
  return created;
}

export async function transitionStockTransfer(ctx: FactoryContext, input: unknown) {
  const parsed = transitionTransferSchema.parse(input);
  const db = getDb();

  const updated = await db.transaction(async (tx) => {
    const locked = await tx.execute<{
      id: string;
      transfer_number: string;
      from_warehouse_id: string;
      to_warehouse_id: string;
      status: StockTransferStatus;
    }>(sql`
      SELECT id, transfer_number, from_warehouse_id, to_warehouse_id, status
      FROM manufacturing.stock_transfers
      WHERE organization_id = ${ctx.organizationId}
        AND id = ${parsed.transferId}
      FOR UPDATE
    `);

    const transfer = locked.rows[0];
    if (!transfer) {
      throw new NotFoundError("Stock transfer not found.");
    }

    const lines = await tx
      .select()
      .from(stockTransferLines)
      .where(eq(stockTransferLines.stockTransferId, transfer.id));

    if (parsed.action === "submit") {
      if (transfer.status !== "draft") {
        throw new ValidationError("Only draft transfers can be submitted.");
      }
      const [res] = await tx
        .update(stockTransfers)
        .set({ status: "submitted", updatedAt: new Date() })
        .where(eq(stockTransfers.id, transfer.id))
        .returning();
      return res;
    }

    if (parsed.action === "approve") {
      if (transfer.status !== "submitted" && transfer.status !== "draft") {
        throw new ValidationError("Only draft or submitted transfers can be approved.");
      }
      const [res] = await tx
        .update(stockTransfers)
        .set({ status: "approved", approvedBy: ctx.user.userId, updatedAt: new Date() })
        .where(eq(stockTransfers.id, transfer.id))
        .returning();
      return res;
    }

    if (parsed.action === "dispatch") {
      if (transfer.status !== "approved") {
        throw new ValidationError("Transfer must be approved before dispatch.");
      }

      for (const line of lines) {
        const [item] = await tx
          .select()
          .from(inventoryItems)
          .where(eq(inventoryItems.id, line.inventoryItemId))
          .limit(1);
        if (!item) continue;

        const srcBal = await lockOrCreateBalanceRow(tx, {
          organizationId: ctx.organizationId,
          inventoryItemId: line.inventoryItemId,
          warehouseId: transfer.from_warehouse_id,
          batchId: line.batchId,
        });
        const dstBal = await lockOrCreateBalanceRow(tx, {
          organizationId: ctx.organizationId,
          inventoryItemId: line.inventoryItemId,
          warehouseId: transfer.to_warehouse_id,
          batchId: line.batchId,
        });

        const req4 = parseScaledDecimal(line.requestedQuantity, 4);
        const srcAvail4 = parseScaledDecimal(srcBal.available_quantity, 4);
        if (srcAvail4 < req4) {
          throw new ConflictError(
            `Insufficient available stock at source warehouse for ${item.sku}.`
          );
        }

        const nextSrcAvail = formatScaledDecimal(srcAvail4 - req4, 4);
        const nextDstTransit = formatScaledDecimal(
          parseScaledDecimal(dstBal.in_transit_quantity, 4) + req4,
          4
        );

        await tx
          .update(inventoryBalances)
          .set({ availableQuantity: nextSrcAvail, updatedAt: new Date() })
          .where(eq(inventoryBalances.id, srcBal.id));

        await tx
          .update(inventoryBalances)
          .set({ inTransitQuantity: nextDstTransit, updatedAt: new Date() })
          .where(eq(inventoryBalances.id, dstBal.id));

        await tx
          .update(stockTransferLines)
          .set({ dispatchedQuantity: line.requestedQuantity })
          .where(eq(stockTransferLines.id, line.id));

        const movSeq = await reserveInventorySequence(tx, ctx.organizationId, "next_movement_seq");
        await tx.insert(inventoryMovements).values({
          organizationId: ctx.organizationId,
          movementReference: buildSequenceCode("MOV", movSeq),
          inventoryItemId: item.id,
          warehouseId: transfer.from_warehouse_id,
          batchId: line.batchId,
          movementType: "transfer_outward",
          quantity: line.requestedQuantity,
          unitId: item.baseUnitId,
          baseQuantity: line.requestedQuantity,
          previousBalance: srcBal.available_quantity,
          resultingBalance: nextSrcAvail,
          unitCost: item.averageUnitCost,
          movementValue: computeInventoryValue(line.requestedQuantity, item.averageUnitCost),
          sourceModule: "stock_transfer",
          sourceRecordId: transfer.id,
          reason: `Dispatched transfer ${transfer.transfer_number}`,
          idempotencyKey: `trf_dispatch:${transfer.id}:${line.id}`,
          createdBy: ctx.user.userId,
        });
      }

      const [res] = await tx
        .update(stockTransfers)
        .set({ status: "in_transit", dispatchedBy: ctx.user.userId, updatedAt: new Date() })
        .where(eq(stockTransfers.id, transfer.id))
        .returning();
      return res;
    }

    if (parsed.action === "receive") {
      if (transfer.status !== "in_transit" && transfer.status !== "dispatched") {
        throw new ValidationError("Only in-transit transfers can be received.");
      }

      const recMap = new Map((parsed.receivedLines ?? []).map((r) => [r.transferLineId, r]));

      for (const line of lines) {
        const [item] = await tx
          .select()
          .from(inventoryItems)
          .where(eq(inventoryItems.id, line.inventoryItemId))
          .limit(1);
        if (!item) continue;

        const override = recMap.get(line.id);
        const recQtyStr = override?.receivedQuantity ?? line.dispatchedQuantity;
        const dmgQtyStr = override?.damagedQuantity ?? "0";
        const disp4 = parseScaledDecimal(line.dispatchedQuantity, 4);
        const rec4 = parseScaledDecimal(recQtyStr, 4);
        const dmg4 = parseScaledDecimal(dmgQtyStr, 4);
        if (rec4 + dmg4 > disp4) {
          throw new ValidationError(
            "Received + damaged quantity cannot exceed dispatched quantity."
          );
        }

        const dstBal = await lockOrCreateBalanceRow(tx, {
          organizationId: ctx.organizationId,
          inventoryItemId: line.inventoryItemId,
          warehouseId: transfer.to_warehouse_id,
          batchId: line.batchId,
        });

        const transit4 = parseScaledDecimal(dstBal.in_transit_quantity, 4);
        const avail4 = parseScaledDecimal(dstBal.available_quantity, 4);
        const dmgBal4 = parseScaledDecimal(dstBal.damaged_quantity, 4);

        const nextTransit = formatScaledDecimal(
          transit4 >= disp4 ? transit4 - disp4 : BigInt(0),
          4
        );
        const nextAvail = formatScaledDecimal(avail4 + rec4, 4);
        const nextDmg = formatScaledDecimal(dmgBal4 + dmg4, 4);

        await tx
          .update(inventoryBalances)
          .set({
            inTransitQuantity: nextTransit,
            availableQuantity: nextAvail,
            damagedQuantity: nextDmg,
            updatedAt: new Date(),
          })
          .where(eq(inventoryBalances.id, dstBal.id));

        await tx
          .update(stockTransferLines)
          .set({ receivedQuantity: recQtyStr, damagedQuantity: dmgQtyStr })
          .where(eq(stockTransferLines.id, line.id));

        const movSeq = await reserveInventorySequence(tx, ctx.organizationId, "next_movement_seq");
        await tx.insert(inventoryMovements).values({
          organizationId: ctx.organizationId,
          movementReference: buildSequenceCode("MOV", movSeq),
          inventoryItemId: item.id,
          warehouseId: transfer.to_warehouse_id,
          batchId: line.batchId,
          movementType: "transfer_inward",
          quantity: recQtyStr,
          unitId: item.baseUnitId,
          baseQuantity: recQtyStr,
          previousBalance: dstBal.available_quantity,
          resultingBalance: nextAvail,
          unitCost: item.averageUnitCost,
          movementValue: computeInventoryValue(recQtyStr, item.averageUnitCost),
          sourceModule: "stock_transfer",
          sourceRecordId: transfer.id,
          reason: `Received transfer ${transfer.transfer_number}`,
          idempotencyKey: `trf_receive:${transfer.id}:${line.id}`,
          createdBy: ctx.user.userId,
        });
      }

      const [res] = await tx
        .update(stockTransfers)
        .set({ status: "completed", receivedBy: ctx.user.userId, updatedAt: new Date() })
        .where(eq(stockTransfers.id, transfer.id))
        .returning();
      return res;
    }

    const nextStatus = parsed.action === "reject" ? "rejected" : "cancelled";
    if (["in_transit", "received", "completed"].includes(transfer.status)) {
      throw new ValidationError(`Cannot ${parsed.action} transfer in '${transfer.status}' status.`);
    }
    const [res] = await tx
      .update(stockTransfers)
      .set({ status: nextStatus, updatedAt: new Date() })
      .where(eq(stockTransfers.id, transfer.id))
      .returning();
    return res;
  });

  await recordSecurityEvent({
    eventType: "factory.inventory.transfer.transitioned",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { transferId: updated.id, status: updated.status },
  });
  revalidateInventoryPaths();
  return updated;
}

export async function createStockCountSession(ctx: FactoryContext, input: unknown) {
  const parsed = createStockCountSchema.parse(input);
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const seq = await reserveInventorySequence(tx, ctx.organizationId, "next_count_seq");
    const [session] = await tx
      .insert(stockCountSessions)
      .values({
        organizationId: ctx.organizationId,
        countNumber: buildSequenceCode("CNT", seq),
        warehouseId: parsed.warehouseId,
        countDate: parsed.countDate,
        status: "pending_review",
        notes: parsed.notes || null,
        createdBy: ctx.user.userId,
      })
      .returning();

    for (const line of parsed.lines) {
      const balRows = await tx
        .select({ availableQuantity: inventoryBalances.availableQuantity })
        .from(inventoryBalances)
        .where(
          and(
            eq(inventoryBalances.organizationId, ctx.organizationId),
            eq(inventoryBalances.inventoryItemId, line.inventoryItemId),
            eq(inventoryBalances.warehouseId, parsed.warehouseId)
          )
        );
      let expected4 = BigInt(0);
      for (const b of balRows) {
        expected4 += parseScaledDecimal(b.availableQuantity, 4);
      }
      const counted4 = parseScaledDecimal(line.countedQuantity, 4);
      const variance4 = counted4 - expected4;

      await tx.insert(stockCountLines).values({
        organizationId: ctx.organizationId,
        stockCountSessionId: session.id,
        inventoryItemId: line.inventoryItemId,
        expectedQuantity: formatScaledDecimal(expected4, 4),
        countedQuantity: line.countedQuantity,
        varianceQuantity: formatScaledDecimal(variance4, 4),
      });
    }

    return session;
  });

  revalidateInventoryPaths();
  return created;
}

export async function createStockAdjustment(ctx: FactoryContext, input: unknown) {
  const parsed = createStockAdjustmentSchema.parse(input);
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const seq = await reserveInventorySequence(tx, ctx.organizationId, "next_adjustment_seq");
    const [adj] = await tx
      .insert(stockAdjustments)
      .values({
        organizationId: ctx.organizationId,
        adjustmentNumber: buildSequenceCode("ADJ", seq),
        warehouseId: parsed.warehouseId,
        countSessionId: parsed.countSessionId || null,
        reason: parsed.reason,
        notes: parsed.notes || null,
        status: "pending_approval",
        createdBy: ctx.user.userId,
      })
      .returning();

    for (const line of parsed.lines) {
      const bal = await lockOrCreateBalanceRow(tx, {
        organizationId: ctx.organizationId,
        inventoryItemId: line.inventoryItemId,
        warehouseId: parsed.warehouseId,
        batchId: line.batchId,
      });
      const expected4 = parseScaledDecimal(bal.available_quantity, 4);
      const counted4 = parseScaledDecimal(line.countedQuantity, 4);
      const variance4 = counted4 - expected4;

      await tx.insert(stockAdjustmentLines).values({
        organizationId: ctx.organizationId,
        stockAdjustmentId: adj.id,
        inventoryItemId: line.inventoryItemId,
        batchId: line.batchId || null,
        expectedQuantity: formatScaledDecimal(expected4, 4),
        countedQuantity: line.countedQuantity,
        varianceQuantity: formatScaledDecimal(variance4, 4),
      });
    }

    return adj;
  });

  revalidateInventoryPaths();
  return created;
}

export async function decideStockAdjustment(ctx: FactoryContext, input: unknown) {
  const parsed = decideStockAdjustmentSchema.parse(input);
  const db = getDb();

  const updated = await db.transaction(async (tx) => {
    const [adj] = await tx
      .select()
      .from(stockAdjustments)
      .where(
        and(
          eq(stockAdjustments.organizationId, ctx.organizationId),
          eq(stockAdjustments.id, parsed.adjustmentId)
        )
      )
      .limit(1);

    if (!adj) {
      throw new NotFoundError("Stock adjustment not found.");
    }
    if (adj.status !== "pending_approval") {
      throw new ValidationError(`Adjustment is already '${adj.status}'.`);
    }

    if (parsed.decision === "rejected") {
      const [rejected] = await tx
        .update(stockAdjustments)
        .set({ status: "rejected", approvedBy: ctx.user.userId, approvedAt: new Date() })
        .where(eq(stockAdjustments.id, adj.id))
        .returning();
      return rejected;
    }

    const lines = await tx
      .select()
      .from(stockAdjustmentLines)
      .where(eq(stockAdjustmentLines.stockAdjustmentId, adj.id));

    for (const line of lines) {
      const [item] = await tx
        .select()
        .from(inventoryItems)
        .where(eq(inventoryItems.id, line.inventoryItemId))
        .limit(1);
      if (!item) continue;

      const bal = await lockOrCreateBalanceRow(tx, {
        organizationId: ctx.organizationId,
        inventoryItemId: line.inventoryItemId,
        warehouseId: adj.warehouseId,
        batchId: line.batchId,
      });

      const currentAvail4 = parseScaledDecimal(bal.available_quantity, 4);
      const variance4 = parseScaledDecimal(line.varianceQuantity, 4);
      const nextAvail4 = currentAvail4 + variance4;
      if (nextAvail4 < BigInt(0) && !item.allowNegativeStock) {
        throw new ConflictError(`Adjustment would result in negative stock for ${item.sku}.`);
      }

      const nextAvailStr = formatScaledDecimal(nextAvail4, 4);
      await tx
        .update(inventoryBalances)
        .set({ availableQuantity: nextAvailStr, updatedAt: new Date() })
        .where(eq(inventoryBalances.id, bal.id));

      const absVariance4 = variance4 < BigInt(0) ? -variance4 : variance4;
      const absVarianceStr = formatScaledDecimal(absVariance4, 4);
      const movSeq = await reserveInventorySequence(tx, ctx.organizationId, "next_movement_seq");
      await tx.insert(inventoryMovements).values({
        organizationId: ctx.organizationId,
        movementReference: buildSequenceCode("MOV", movSeq),
        inventoryItemId: item.id,
        warehouseId: adj.warehouseId,
        batchId: line.batchId,
        movementType: "stock_adjustment",
        quantity: absVarianceStr,
        unitId: item.baseUnitId,
        baseQuantity: line.varianceQuantity,
        previousBalance: bal.available_quantity,
        resultingBalance: nextAvailStr,
        unitCost: item.averageUnitCost,
        movementValue: computeInventoryValue(absVarianceStr, item.averageUnitCost),
        sourceModule: "stock_adjustment",
        sourceRecordId: adj.id,
        reason: adj.reason,
        idempotencyKey: `adj:${adj.id}:${line.id}`,
        createdBy: ctx.user.userId,
      });

      await syncItemAlertsTx(tx, ctx.organizationId, item.id, adj.warehouseId);
    }

    const [posted] = await tx
      .update(stockAdjustments)
      .set({ status: "posted", approvedBy: ctx.user.userId, approvedAt: new Date() })
      .where(eq(stockAdjustments.id, adj.id))
      .returning();

    return posted;
  });

  await recordSecurityEvent({
    eventType: "factory.inventory.adjustment.decided",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { adjustmentId: updated.id, status: updated.status },
  });
  revalidateInventoryPaths();
  return updated;
}

export async function recordDamageOrQuarantine(ctx: FactoryContext, input: unknown) {
  const parsed = recordDamageSchema.parse(input);
  const db = getDb();
  const qty4 = parseScaledDecimal(parsed.quantity, 4);

  const created = await db.transaction(async (tx) => {
    const [item] = await tx
      .select()
      .from(inventoryItems)
      .where(
        and(
          eq(inventoryItems.organizationId, ctx.organizationId),
          eq(inventoryItems.id, parsed.inventoryItemId)
        )
      )
      .limit(1);
    if (!item) throw new NotFoundError("Inventory item not found.");

    const bal = await lockOrCreateBalanceRow(tx, {
      organizationId: ctx.organizationId,
      inventoryItemId: item.id,
      warehouseId: parsed.warehouseId,
      batchId: parsed.batchId,
    });

    const avail4 = parseScaledDecimal(bal.available_quantity, 4);
    if (avail4 < qty4) {
      throw new ConflictError("Insufficient available stock to move to damaged/quarantine.");
    }

    const nextAvailStr = formatScaledDecimal(avail4 - qty4, 4);
    const isQuarantine = parsed.quarantineInsteadOfDamage || parsed.recordType === "quarantine";
    const nextQuar = isQuarantine
      ? formatScaledDecimal(parseScaledDecimal(bal.quarantined_quantity, 4) + qty4, 4)
      : bal.quarantined_quantity;
    const nextDmg = !isQuarantine
      ? formatScaledDecimal(parseScaledDecimal(bal.damaged_quantity, 4) + qty4, 4)
      : bal.damaged_quantity;

    await tx
      .update(inventoryBalances)
      .set({
        availableQuantity: nextAvailStr,
        quarantinedQuantity: nextQuar,
        damagedQuantity: nextDmg,
        updatedAt: new Date(),
      })
      .where(eq(inventoryBalances.id, bal.id));

    const dmgSeq = await reserveInventorySequence(tx, ctx.organizationId, "next_damage_seq");
    const costImpact = computeInventoryValue(parsed.quantity, item.averageUnitCost);
    const [record] = await tx
      .insert(damageWastageRecords)
      .values({
        organizationId: ctx.organizationId,
        recordNumber: buildSequenceCode("DMG", dmgSeq),
        inventoryItemId: item.id,
        warehouseId: parsed.warehouseId,
        batchId: parsed.batchId || null,
        recordType: parsed.recordType,
        quantity: parsed.quantity,
        unitCost: item.averageUnitCost,
        costImpact,
        reason: parsed.reason,
        status: isQuarantine ? "quarantined" : "recorded",
        createdBy: ctx.user.userId,
      })
      .returning();

    const movSeq = await reserveInventorySequence(tx, ctx.organizationId, "next_movement_seq");
    await tx.insert(inventoryMovements).values({
      organizationId: ctx.organizationId,
      movementReference: buildSequenceCode("MOV", movSeq),
      inventoryItemId: item.id,
      warehouseId: parsed.warehouseId,
      batchId: parsed.batchId || null,
      movementType: isQuarantine ? "quarantine" : "damage",
      quantity: parsed.quantity,
      unitId: item.baseUnitId,
      baseQuantity: parsed.quantity,
      previousBalance: bal.available_quantity,
      resultingBalance: nextAvailStr,
      unitCost: item.averageUnitCost,
      movementValue: costImpact,
      sourceModule: "damage_wastage",
      sourceRecordId: record.id,
      reason: parsed.reason,
      createdBy: ctx.user.userId,
    });

    return record;
  });

  revalidateInventoryPaths();
  return created;
}

export async function writeOffDamagedStock(ctx: FactoryContext, input: unknown) {
  const parsed = writeOffDamageSchema.parse(input);
  const db = getDb();

  const updated = await db.transaction(async (tx) => {
    const [rec] = await tx
      .select()
      .from(damageWastageRecords)
      .where(
        and(
          eq(damageWastageRecords.organizationId, ctx.organizationId),
          eq(damageWastageRecords.id, parsed.damageRecordId)
        )
      )
      .limit(1);
    if (!rec) throw new NotFoundError("Damage record not found.");
    if (rec.status === "written_off") {
      throw new ConflictError("Damage record is already written off.");
    }

    const [item] = await tx
      .select()
      .from(inventoryItems)
      .where(eq(inventoryItems.id, rec.inventoryItemId))
      .limit(1);
    if (!item) throw new NotFoundError("Inventory item not found.");

    const bal = await lockOrCreateBalanceRow(tx, {
      organizationId: ctx.organizationId,
      inventoryItemId: rec.inventoryItemId,
      warehouseId: rec.warehouseId,
      batchId: rec.batchId,
    });

    const qty4 = parseScaledDecimal(rec.quantity, 4);
    const dmg4 = parseScaledDecimal(bal.damaged_quantity, 4);
    const quar4 = parseScaledDecimal(bal.quarantined_quantity, 4);

    if (rec.status === "quarantined") {
      if (quar4 < qty4) throw new ConflictError("Insufficient quarantined balance for write-off.");
      await tx
        .update(inventoryBalances)
        .set({ quarantinedQuantity: formatScaledDecimal(quar4 - qty4, 4), updatedAt: new Date() })
        .where(eq(inventoryBalances.id, bal.id));
    } else {
      if (dmg4 < qty4) throw new ConflictError("Insufficient damaged balance for write-off.");
      await tx
        .update(inventoryBalances)
        .set({ damagedQuantity: formatScaledDecimal(dmg4 - qty4, 4), updatedAt: new Date() })
        .where(eq(inventoryBalances.id, bal.id));
    }

    const [writtenOff] = await tx
      .update(damageWastageRecords)
      .set({ status: "written_off", approvedBy: ctx.user.userId })
      .where(eq(damageWastageRecords.id, rec.id))
      .returning();

    const movSeq = await reserveInventorySequence(tx, ctx.organizationId, "next_movement_seq");
    await tx.insert(inventoryMovements).values({
      organizationId: ctx.organizationId,
      movementReference: buildSequenceCode("MOV", movSeq),
      inventoryItemId: item.id,
      warehouseId: rec.warehouseId,
      batchId: rec.batchId,
      movementType: "wastage",
      quantity: rec.quantity,
      unitId: item.baseUnitId,
      baseQuantity: rec.quantity,
      previousBalance: bal.damaged_quantity,
      resultingBalance: formatScaledDecimal(
        rec.status === "quarantined" ? quar4 - qty4 : dmg4 - qty4,
        4
      ),
      unitCost: rec.unitCost,
      movementValue: rec.costImpact,
      sourceModule: "damage_writeoff",
      sourceRecordId: rec.id,
      reason: `Authorized write-off: ${rec.reason}`,
      idempotencyKey: `writeoff:${rec.id}`,
      createdBy: ctx.user.userId,
    });

    return writtenOff;
  });

  revalidateInventoryPaths();
  return updated;
}

export async function reverseMovement(ctx: FactoryContext, input: unknown) {
  const parsed = reverseMovementSchema.parse(input);
  const db = getDb();

  const reversal = await db.transaction(async (tx) => {
    const [orig] = await tx
      .select()
      .from(inventoryMovements)
      .where(
        and(
          eq(inventoryMovements.organizationId, ctx.organizationId),
          eq(inventoryMovements.id, parsed.movementId)
        )
      )
      .limit(1);
    if (!orig) throw new NotFoundError("Original movement not found.");
    if (orig.movementType === "reversal") {
      throw new ValidationError("Cannot reverse a reversal movement.");
    }

    const existingRev = await tx
      .select({ id: inventoryMovements.id })
      .from(inventoryMovements)
      .where(
        and(
          eq(inventoryMovements.organizationId, ctx.organizationId),
          eq(inventoryMovements.reversedMovementId, orig.id)
        )
      )
      .limit(1);
    if (existingRev.length > 0) {
      throw new ConflictError("This movement has already been reversed.");
    }

    const bal = await lockOrCreateBalanceRow(tx, {
      organizationId: ctx.organizationId,
      inventoryItemId: orig.inventoryItemId,
      warehouseId: orig.warehouseId,
      batchId: orig.batchId,
    });

    const prev4 = parseScaledDecimal(orig.previousBalance, 4);
    const res4 = parseScaledDecimal(orig.resultingBalance, 4);
    const delta4 = res4 - prev4; // positive if original added to available, negative if it deducted
    const currentAvail4 = parseScaledDecimal(bal.available_quantity, 4);
    const nextAvail4 = currentAvail4 - delta4;

    if (nextAvail4 < BigInt(0)) {
      throw new ConflictError("Reversal would result in negative available stock.");
    }

    const nextAvailStr = formatScaledDecimal(nextAvail4, 4);
    await tx
      .update(inventoryBalances)
      .set({ availableQuantity: nextAvailStr, updatedAt: new Date() })
      .where(eq(inventoryBalances.id, bal.id));

    const movSeq = await reserveInventorySequence(tx, ctx.organizationId, "next_movement_seq");
    const [rev] = await tx
      .insert(inventoryMovements)
      .values({
        organizationId: ctx.organizationId,
        movementReference: buildSequenceCode("MOV", movSeq),
        inventoryItemId: orig.inventoryItemId,
        warehouseId: orig.warehouseId,
        locationId: orig.locationId,
        batchId: orig.batchId,
        movementType: "reversal",
        quantity: orig.quantity,
        unitId: orig.unitId,
        baseQuantity: orig.baseQuantity,
        previousBalance: bal.available_quantity,
        resultingBalance: nextAvailStr,
        unitCost: orig.unitCost,
        movementValue: orig.movementValue,
        sourceModule: "inventory_reversal",
        sourceRecordId: orig.id,
        reversedMovementId: orig.id,
        reason: parsed.reason,
        idempotencyKey: `rev:${orig.id}`,
        createdBy: ctx.user.userId,
      })
      .returning();

    return rev;
  });

  await recordSecurityEvent({
    eventType: "factory.inventory.movement.reversed",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { originalMovementId: parsed.movementId, reversalMovementId: reversal.id },
  });
  revalidateInventoryPaths();
  return reversal;
}

export async function listStockLedger(
  organizationId: string,
  filters?: { movementType?: string; warehouseId?: string }
) {
  const db = getDb();
  const conditions = [eq(inventoryMovements.organizationId, organizationId)];
  if (filters?.movementType && filters.movementType !== "all") {
    conditions.push(
      eq(inventoryMovements.movementType, filters.movementType as InventoryMovementType)
    );
  }
  if (filters?.warehouseId && filters.warehouseId !== "all") {
    conditions.push(eq(inventoryMovements.warehouseId, filters.warehouseId));
  }

  return db
    .select({
      id: inventoryMovements.id,
      movementReference: inventoryMovements.movementReference,
      sku: inventoryItems.sku,
      productName: products.name,
      warehouseName: warehouses.name,
      movementType: inventoryMovements.movementType,
      baseQuantity: inventoryMovements.baseQuantity,
      previousBalance: inventoryMovements.previousBalance,
      resultingBalance: inventoryMovements.resultingBalance,
      unitCost: inventoryMovements.unitCost,
      movementValue: inventoryMovements.movementValue,
      sourceModule: inventoryMovements.sourceModule,
      reason: inventoryMovements.reason,
      createdAt: inventoryMovements.createdAt,
    })
    .from(inventoryMovements)
    .innerJoin(inventoryItems, eq(inventoryMovements.inventoryItemId, inventoryItems.id))
    .innerJoin(products, eq(inventoryItems.productId, products.id))
    .innerJoin(warehouses, eq(inventoryMovements.warehouseId, warehouses.id))
    .where(and(...conditions))
    .orderBy(desc(inventoryMovements.createdAt))
    .limit(150);
}

export async function listPendingGrnsForInventory(organizationId: string) {
  const db = getDb();
  return db
    .select({
      id: goodsReceipts.id,
      grnNumber: goodsReceipts.grnNumber,
      poNumber: purchaseOrders.poNumber,
      receiptDate: goodsReceipts.receiptDate,
      status: goodsReceipts.status,
      inventoryPostingStatus: goodsReceipts.inventoryPostingStatus,
    })
    .from(goodsReceipts)
    .innerJoin(purchaseOrders, eq(goodsReceipts.purchaseOrderId, purchaseOrders.id))
    .where(
      and(
        eq(goodsReceipts.organizationId, organizationId),
        eq(goodsReceipts.inventoryPostingStatus, "pending_phase_11_inventory")
      )
    )
    .orderBy(desc(goodsReceipts.createdAt))
    .limit(50);
}

export async function listBatches(organizationId: string) {
  const db = getDb();
  return db
    .select({
      id: inventoryBatches.id,
      internalBatchNumber: inventoryBatches.internalBatchNumber,
      supplierBatchNumber: inventoryBatches.supplierBatchNumber,
      sku: inventoryItems.sku,
      productName: products.name,
      warehouseName: warehouses.name,
      receivingDate: inventoryBatches.receivingDate,
      expiryDate: inventoryBatches.expiryDate,
      originalQuantity: inventoryBatches.originalQuantity,
      remainingQuantity: inventoryBatches.remainingQuantity,
      unitCost: inventoryBatches.unitCost,
      qualityStatus: inventoryBatches.qualityStatus,
    })
    .from(inventoryBatches)
    .innerJoin(inventoryItems, eq(inventoryBatches.inventoryItemId, inventoryItems.id))
    .innerJoin(products, eq(inventoryItems.productId, products.id))
    .innerJoin(warehouses, eq(inventoryBatches.warehouseId, warehouses.id))
    .where(eq(inventoryBatches.organizationId, organizationId))
    .orderBy(desc(inventoryBatches.createdAt))
    .limit(150);
}

export async function listTransfers(organizationId: string) {
  const db = getDb();
  return db
    .select()
    .from(stockTransfers)
    .where(eq(stockTransfers.organizationId, organizationId))
    .orderBy(desc(stockTransfers.createdAt))
    .limit(100);
}

export async function listAdjustmentsAndCounts(organizationId: string) {
  const db = getDb();
  const [adjustments, counts] = await Promise.all([
    db
      .select()
      .from(stockAdjustments)
      .where(eq(stockAdjustments.organizationId, organizationId))
      .orderBy(desc(stockAdjustments.createdAt))
      .limit(100),
    db
      .select()
      .from(stockCountSessions)
      .where(eq(stockCountSessions.organizationId, organizationId))
      .orderBy(desc(stockCountSessions.createdAt))
      .limit(100),
  ]);
  return { adjustments, counts };
}

export async function listDamageAndAlerts(organizationId: string) {
  const db = getDb();
  const [damageRecords, alerts] = await Promise.all([
    db
      .select({
        id: damageWastageRecords.id,
        recordNumber: damageWastageRecords.recordNumber,
        sku: inventoryItems.sku,
        warehouseName: warehouses.name,
        recordType: damageWastageRecords.recordType,
        quantity: damageWastageRecords.quantity,
        costImpact: damageWastageRecords.costImpact,
        reason: damageWastageRecords.reason,
        status: damageWastageRecords.status,
        createdAt: damageWastageRecords.createdAt,
      })
      .from(damageWastageRecords)
      .innerJoin(inventoryItems, eq(damageWastageRecords.inventoryItemId, inventoryItems.id))
      .innerJoin(warehouses, eq(damageWastageRecords.warehouseId, warehouses.id))
      .where(eq(damageWastageRecords.organizationId, organizationId))
      .orderBy(desc(damageWastageRecords.createdAt))
      .limit(100),
    db
      .select()
      .from(inventoryAlerts)
      .where(eq(inventoryAlerts.organizationId, organizationId))
      .orderBy(desc(inventoryAlerts.createdAt))
      .limit(100),
  ]);
  return { damageRecords, alerts };
}

export async function exportInventoryCsv(organizationId: string, includeCost: boolean) {
  const items = await listInventoryItems(organizationId);
  const headers = [
    "SKU",
    "Product Name",
    "Type",
    "Base Unit",
    "Available",
    "Reserved",
    "Committed",
    "Quarantined",
    "Damaged",
    "In Transit",
    "Physical On Hand",
    ...(includeCost ? ["Average Unit Cost", "Total Cost Valuation"] : []),
  ];

  const rows = items.map((i) =>
    [
      i.sku,
      i.productName,
      i.productType,
      i.baseUnitCode,
      i.availableQuantity,
      i.reservedQuantity,
      i.committedQuantity,
      i.quarantinedQuantity,
      i.damagedQuantity,
      i.inTransitQuantity,
      i.physicalOnHand,
      ...(includeCost ? [i.averageUnitCost, i.totalCostValue] : []),
    ]
      .map((cell) => sanitizeCsvCell(String(cell ?? "")))
      .join(",")
  );

  return [headers.join(","), ...rows].join("\n");
}

/**
 * Future Phase 12 (Manufacturing) & Phase 13 (Sales) Integration Contract:
 * Authoritative availability check scoped strictly to organizationId.
 */
export async function checkStockAvailability(
  organizationId: string,
  inventoryItemId: string
): Promise<{ availableQuantity: string; reservedQuantity: string; committedQuantity: string }> {
  const db = getDb();
  const rows = await db
    .select({
      availableQuantity: inventoryBalances.availableQuantity,
      reservedQuantity: inventoryBalances.reservedQuantity,
      committedQuantity: inventoryBalances.committedQuantity,
    })
    .from(inventoryBalances)
    .where(
      and(
        eq(inventoryBalances.organizationId, organizationId),
        eq(inventoryBalances.inventoryItemId, inventoryItemId)
      )
    );

  let av = BigInt(0);
  let res = BigInt(0);
  let comm = BigInt(0);
  for (const r of rows) {
    av += parseScaledDecimal(r.availableQuantity, 4);
    res += parseScaledDecimal(r.reservedQuantity, 4);
    comm += parseScaledDecimal(r.committedQuantity, 4);
  }
  return {
    availableQuantity: formatScaledDecimal(av, 4),
    reservedQuantity: formatScaledDecimal(res, 4),
    committedQuantity: formatScaledDecimal(comm, 4),
  };
}
