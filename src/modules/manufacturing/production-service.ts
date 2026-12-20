import "server-only";
import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import {
  checkStockAvailability,
  postStockMovement,
  releaseReservation,
  reserveStock,
} from "@/modules/manufacturing/inventory-service";
import {
  computeBomRequiredQuantity,
  computeMaterialShortage,
  computeUnitProductionCost,
  detectBomCycle,
  isMachineScheduleOverlapping,
  isMaterialReconciled,
  isQualityInspectionReconciled,
} from "@/modules/manufacturing/production-math";
import {
  buildSequenceCode,
  formatScaledDecimal,
  parseScaledDecimal,
} from "@/modules/manufacturing/purchase-math";
import { recordSecurityEvent } from "@/server/auth/audit";
import { getDb } from "@/server/db/client";
import {
  billsOfMaterials,
  bomComponents,
  finishedGoodsReceipts,
  inventoryItems,
  machineDowntimeLogs,
  machineMaintenanceRecords,
  manufacturingCostRecords,
  manufacturingOrderMaterials,
  manufacturingOrderStages,
  manufacturingOrders,
  manufacturingWastage,
  measurementUnits,
  productionBatches,
  productionMachines,
  productionPlans,
  productionShifts,
  products,
  qualityInspections,
  reworkRecords,
  type ManufacturingOrderStatus,
} from "@/server/db/schema";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import {
  completeReworkSchema,
  createBomSchema,
  createMachineSchema,
  createManufacturingOrderSchema,
  createProductionBatchSchema,
  createProductionPlanSchema,
  createQualityInspectionSchema,
  createShiftSchema,
  moMaterialReconciliationSchema,
  receiveFinishedGoodsSchema,
  recordWastageSchema,
} from "@/validations/production";

type DbTx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

const DEFAULT_STAGES = [
  "Material Preparation",
  "Forming",
  "Trimming",
  "Printing",
  "Inspection",
  "Packaging",
];

async function reserveProductionSequence(
  tx: DbTx,
  organizationId: string,
  column:
    | "next_bom_seq"
    | "next_plan_seq"
    | "next_mo_seq"
    | "next_prod_batch_seq"
    | "next_inspection_seq"
    | "next_wastage_seq"
    | "next_fg_receipt_seq"
    | "next_rework_seq"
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

function revalidateManufacturingPaths() {
  revalidatePath("/factory/manufacturing");
  revalidatePath("/factory/manufacturing/boms");
  revalidatePath("/factory/manufacturing/plans");
  revalidatePath("/factory/manufacturing/orders");
  revalidatePath("/factory/manufacturing/batches");
  revalidatePath("/factory/manufacturing/machines");
  revalidatePath("/factory/manufacturing/shifts");
  revalidatePath("/factory/manufacturing/quality");
  revalidatePath("/factory/manufacturing/wastage");
  revalidatePath("/factory/manufacturing/costing");
  revalidatePath("/factory/inventory");
}

export async function getManufacturingDashboardSummary(organizationId: string) {
  const db = getDb();
  const [orders, batches, machines, wastageRows, costRows] = await Promise.all([
    db
      .select()
      .from(manufacturingOrders)
      .where(eq(manufacturingOrders.organizationId, organizationId))
      .orderBy(desc(manufacturingOrders.createdAt)),
    db.select().from(productionBatches).where(eq(productionBatches.organizationId, organizationId)),
    db
      .select()
      .from(productionMachines)
      .where(eq(productionMachines.organizationId, organizationId)),
    db
      .select()
      .from(manufacturingWastage)
      .where(eq(manufacturingWastage.organizationId, organizationId)),
    db
      .select()
      .from(manufacturingCostRecords)
      .where(eq(manufacturingCostRecords.organizationId, organizationId)),
  ]);

  const todayIso = new Date().toISOString().slice(0, 10);
  let planned4 = BigInt(0);
  let accepted4 = BigInt(0);
  let rejected4 = BigInt(0);
  let delayedCount = 0;

  for (const mo of orders) {
    planned4 += parseScaledDecimal(mo.plannedQuantity, 4);
    accepted4 += parseScaledDecimal(mo.acceptedQuantity, 4);
    rejected4 += parseScaledDecimal(mo.rejectedQuantity, 4);
    if (
      !["closed", "cancelled", "finished_goods_received"].includes(mo.status) &&
      mo.expectedCompletionDate < todayIso
    ) {
      delayedCount += 1;
    }
  }

  let totalCostPaise = BigInt(0);
  let totalCostAccepted4 = BigInt(0);
  for (const c of costRows) {
    totalCostPaise += parseScaledDecimal(c.totalBatchCost, 2);
    totalCostAccepted4 += parseScaledDecimal(c.acceptedOutputQuantity, 4);
  }

  let totalWastage4 = BigInt(0);
  for (const w of wastageRows) {
    totalWastage4 += parseScaledDecimal(w.quantity, 4);
  }

  const avgCost = computeUnitProductionCost({
    totalAllocableCost: formatScaledDecimal(totalCostPaise, 2),
    acceptedOutputQty: formatScaledDecimal(totalCostAccepted4, 4),
  });

  return {
    totalOrders: orders.length,
    inProgressOrders: orders.filter((o) => o.status === "in_progress").length,
    completedOrders: orders.filter((o) =>
      ["production_completed", "finished_goods_received", "closed"].includes(o.status)
    ).length,
    pendingOrders: orders.filter((o) =>
      ["draft", "submitted", "approved", "material_reserved", "ready_for_production"].includes(
        o.status
      )
    ).length,
    shortageOrders: orders.filter((o) => o.status === "material_shortage").length,
    delayedOrders: delayedCount,
    plannedProductionQty: formatScaledDecimal(planned4, 4),
    acceptedOutputQty: formatScaledDecimal(accepted4, 4),
    rejectedOutputQty: formatScaledDecimal(rejected4, 4),
    activeBatches: batches.filter((b) => b.qcStatus === "pending").length,
    qcPendingBatches: batches.filter((b) => ["pending", "under_inspection"].includes(b.qcStatus))
      .length,
    machinesRunning: machines.filter((m) => m.status === "running").length,
    machinesTotal: machines.length,
    totalWastageQty: formatScaledDecimal(totalWastage4, 4),
    totalManufacturingCost: formatScaledDecimal(totalCostPaise, 2),
    averageCostPerUnit: avgCost.unitCost,
    recentOrders: orders.slice(0, 8),
  };
}

export async function listBoms(organizationId: string) {
  const db = getDb();
  return db
    .select({
      id: billsOfMaterials.id,
      bomCode: billsOfMaterials.bomCode,
      bomName: billsOfMaterials.bomName,
      productId: billsOfMaterials.productId,
      productName: products.name,
      version: billsOfMaterials.version,
      outputQuantity: billsOfMaterials.outputQuantity,
      outputUnitCode: measurementUnits.code,
      effectiveDate: billsOfMaterials.effectiveDate,
      approvalStatus: billsOfMaterials.approvalStatus,
      isActive: billsOfMaterials.isActive,
    })
    .from(billsOfMaterials)
    .innerJoin(products, eq(billsOfMaterials.productId, products.id))
    .innerJoin(measurementUnits, eq(billsOfMaterials.outputUnitId, measurementUnits.id))
    .where(eq(billsOfMaterials.organizationId, organizationId))
    .orderBy(desc(billsOfMaterials.createdAt));
}

export async function createBom(ctx: FactoryContext, input: unknown) {
  const parsed = createBomSchema.parse(input);
  const db = getDb();

  const existingBoms = await db
    .select({ id: billsOfMaterials.id, productId: billsOfMaterials.productId })
    .from(billsOfMaterials)
    .where(eq(billsOfMaterials.organizationId, ctx.organizationId));

  const existingCompRows =
    existingBoms.length > 0
      ? await db
          .select({
            bomId: bomComponents.bomId,
            componentProductId: bomComponents.componentProductId,
          })
          .from(bomComponents)
          .where(eq(bomComponents.organizationId, ctx.organizationId))
      : [];

  const bomToProd = new Map(existingBoms.map((b) => [b.id, b.productId]));
  const adjacency = new Map<string, string[]>();
  for (const row of existingCompRows) {
    const parentProd = bomToProd.get(row.bomId);
    if (!parentProd) continue;
    const list = adjacency.get(parentProd) ?? [];
    list.push(row.componentProductId);
    adjacency.set(parentProd, list);
  }
  adjacency.set(
    parsed.productId,
    parsed.components.map((c) => c.componentProductId)
  );

  if (detectBomCycle(parsed.productId, adjacency)) {
    throw new ValidationError("Circular dependency detected in BOM component hierarchy.");
  }

  const created = await db.transaction(async (tx) => {
    const [bom] = await tx
      .insert(billsOfMaterials)
      .values({
        organizationId: ctx.organizationId,
        bomCode: parsed.bomCode.toUpperCase(),
        bomName: parsed.bomName,
        productId: parsed.productId,
        variantId: parsed.variantId || null,
        version: parsed.version,
        outputQuantity: parsed.outputQuantity,
        outputUnitId: parsed.outputUnitId,
        expectedProcessLossPercent: parsed.expectedProcessLossPercent,
        expectedWastagePercent: parsed.expectedWastagePercent,
        estimatedMaterialCost: parsed.estimatedMaterialCost,
        estimatedLaborCost: parsed.estimatedLaborCost,
        estimatedMachineCost: parsed.estimatedMachineCost,
        estimatedOverheadCost: parsed.estimatedOverheadCost,
        effectiveDate: parsed.effectiveDate,
        approvalStatus: parsed.approveImmediately ? "approved" : "draft",
        approvedBy: parsed.approveImmediately ? ctx.user.userId : null,
        createdBy: ctx.user.userId,
      })
      .returning();

    await tx.insert(bomComponents).values(
      parsed.components.map((c) => ({
        organizationId: ctx.organizationId,
        bomId: bom.id,
        componentProductId: c.componentProductId,
        componentVariantId: c.componentVariantId || null,
        inventoryItemId: c.inventoryItemId || null,
        componentType: c.componentType,
        quantityPerOutput: c.quantityPerOutput,
        unitId: c.unitId,
        conversionToBase: c.conversionToBase,
        scrapPercent: c.scrapPercent,
      }))
    );

    return bom;
  });

  await recordSecurityEvent({
    eventType: "factory.manufacturing.bom.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { bomId: created.id, bomCode: created.bomCode, version: created.version },
  });
  revalidateManufacturingPaths();
  return created;
}

export async function listMachinesAndMaintenance(organizationId: string) {
  const db = getDb();
  const [machines, maintenance, downtime] = await Promise.all([
    db
      .select()
      .from(productionMachines)
      .where(eq(productionMachines.organizationId, organizationId))
      .orderBy(asc(productionMachines.machineCode)),
    db
      .select()
      .from(machineMaintenanceRecords)
      .where(eq(machineMaintenanceRecords.organizationId, organizationId))
      .orderBy(desc(machineMaintenanceRecords.scheduledDate)),
    db
      .select()
      .from(machineDowntimeLogs)
      .where(eq(machineDowntimeLogs.organizationId, organizationId))
      .orderBy(desc(machineDowntimeLogs.startedAt))
      .limit(50),
  ]);
  return { machines, maintenance, downtime };
}

export async function createMachine(ctx: FactoryContext, input: unknown) {
  const parsed = createMachineSchema.parse(input);
  const db = getDb();
  const [created] = await db
    .insert(productionMachines)
    .values({
      organizationId: ctx.organizationId,
      machineCode: parsed.machineCode.toUpperCase(),
      name: parsed.name,
      category: parsed.category,
      manufacturerModel: parsed.manufacturerModel || null,
      factoryLocation: parsed.factoryLocation || null,
      ratedCapacity: parsed.ratedCapacity,
      capacityUnit: parsed.capacityUnit,
      status: parsed.status,
      nextMaintenanceDate: parsed.nextMaintenanceDate || null,
    })
    .returning();
  revalidateManufacturingPaths();
  return created;
}

export async function listShifts(organizationId: string) {
  const db = getDb();
  return db
    .select()
    .from(productionShifts)
    .where(eq(productionShifts.organizationId, organizationId))
    .orderBy(asc(productionShifts.code));
}

export async function createShift(ctx: FactoryContext, input: unknown) {
  const parsed = createShiftSchema.parse(input);
  const db = getDb();
  const [created] = await db
    .insert(productionShifts)
    .values({
      organizationId: ctx.organizationId,
      code: parsed.code.toUpperCase(),
      name: parsed.name,
      startTime: parsed.startTime,
      endTime: parsed.endTime,
      supervisorEmployeeId: parsed.supervisorEmployeeId || null,
    })
    .returning();
  revalidateManufacturingPaths();
  return created;
}

export async function listProductionPlans(organizationId: string) {
  const db = getDb();
  return db
    .select({
      id: productionPlans.id,
      planNumber: productionPlans.planNumber,
      planType: productionPlans.planType,
      planningMode: productionPlans.planningMode,
      productName: products.name,
      plannedQuantity: productionPlans.plannedQuantity,
      plannedStartDate: productionPlans.plannedStartDate,
      plannedEndDate: productionPlans.plannedEndDate,
      priority: productionPlans.priority,
      status: productionPlans.status,
    })
    .from(productionPlans)
    .innerJoin(products, eq(productionPlans.productId, products.id))
    .where(eq(productionPlans.organizationId, organizationId))
    .orderBy(desc(productionPlans.createdAt));
}

export async function createProductionPlan(ctx: FactoryContext, input: unknown) {
  const parsed = createProductionPlanSchema.parse(input);
  const db = getDb();
  const created = await db.transaction(async (tx) => {
    const seq = await reserveProductionSequence(tx, ctx.organizationId, "next_plan_seq");
    const [plan] = await tx
      .insert(productionPlans)
      .values({
        organizationId: ctx.organizationId,
        planNumber: buildSequenceCode("PLAN", seq),
        planType: parsed.planType,
        planningMode: parsed.planningMode,
        productId: parsed.productId,
        bomId: parsed.bomId || null,
        machineId: parsed.machineId || null,
        shiftId: parsed.shiftId || null,
        plannedQuantity: parsed.plannedQuantity,
        plannedStartDate: parsed.plannedStartDate,
        plannedEndDate: parsed.plannedEndDate,
        priority: parsed.priority,
        status: "approved",
        notes: parsed.notes || null,
        createdBy: ctx.user.userId,
      })
      .returning();
    return plan;
  });
  revalidateManufacturingPaths();
  return created;
}

export async function listManufacturingOrders(organizationId: string) {
  const db = getDb();
  return db
    .select({
      id: manufacturingOrders.id,
      moNumber: manufacturingOrders.moNumber,
      productId: manufacturingOrders.productId,
      productName: products.name,
      bomVersion: manufacturingOrders.bomVersion,
      plannedQuantity: manufacturingOrders.plannedQuantity,
      acceptedQuantity: manufacturingOrders.acceptedQuantity,
      rejectedQuantity: manufacturingOrders.rejectedQuantity,
      priority: manufacturingOrders.priority,
      plannedStartDate: manufacturingOrders.plannedStartDate,
      expectedCompletionDate: manufacturingOrders.expectedCompletionDate,
      estimatedCost: manufacturingOrders.estimatedCost,
      actualCost: manufacturingOrders.actualCost,
      status: manufacturingOrders.status,
    })
    .from(manufacturingOrders)
    .innerJoin(products, eq(manufacturingOrders.productId, products.id))
    .where(eq(manufacturingOrders.organizationId, organizationId))
    .orderBy(desc(manufacturingOrders.createdAt));
}

export async function getManufacturingOrderDetail(organizationId: string, moId: string) {
  const db = getDb();
  const [mo] = await db
    .select()
    .from(manufacturingOrders)
    .where(
      and(eq(manufacturingOrders.organizationId, organizationId), eq(manufacturingOrders.id, moId))
    )
    .limit(1);

  if (!mo) throw new NotFoundError("Manufacturing order not found.");

  const [materials, stages, batches, inspections, wastage, fgReceipts, costs] = await Promise.all([
    db
      .select({
        id: manufacturingOrderMaterials.id,
        inventoryItemId: manufacturingOrderMaterials.inventoryItemId,
        sku: inventoryItems.sku,
        requiredQuantity: manufacturingOrderMaterials.requiredQuantity,
        reservedQuantity: manufacturingOrderMaterials.reservedQuantity,
        issuedQuantity: manufacturingOrderMaterials.issuedQuantity,
        consumedQuantity: manufacturingOrderMaterials.consumedQuantity,
        returnedQuantity: manufacturingOrderMaterials.returnedQuantity,
        wastedQuantity: manufacturingOrderMaterials.wastedQuantity,
        reservationId: manufacturingOrderMaterials.reservationId,
      })
      .from(manufacturingOrderMaterials)
      .innerJoin(inventoryItems, eq(manufacturingOrderMaterials.inventoryItemId, inventoryItems.id))
      .where(eq(manufacturingOrderMaterials.manufacturingOrderId, mo.id)),
    db
      .select()
      .from(manufacturingOrderStages)
      .where(eq(manufacturingOrderStages.manufacturingOrderId, mo.id))
      .orderBy(asc(manufacturingOrderStages.sequenceOrder)),
    db
      .select()
      .from(productionBatches)
      .where(eq(productionBatches.manufacturingOrderId, mo.id))
      .orderBy(desc(productionBatches.createdAt)),
    db
      .select()
      .from(qualityInspections)
      .where(eq(qualityInspections.manufacturingOrderId, mo.id))
      .orderBy(desc(qualityInspections.createdAt)),
    db
      .select()
      .from(manufacturingWastage)
      .where(eq(manufacturingWastage.manufacturingOrderId, mo.id)),
    db
      .select()
      .from(finishedGoodsReceipts)
      .where(eq(finishedGoodsReceipts.manufacturingOrderId, mo.id)),
    db
      .select()
      .from(manufacturingCostRecords)
      .where(eq(manufacturingCostRecords.manufacturingOrderId, mo.id)),
  ]);

  return { mo, materials, stages, batches, inspections, wastage, fgReceipts, costs };
}

export async function createManufacturingOrder(ctx: FactoryContext, input: unknown) {
  const parsed = createManufacturingOrderSchema.parse(input);
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const [bom] = await tx
      .select()
      .from(billsOfMaterials)
      .where(
        and(
          eq(billsOfMaterials.organizationId, ctx.organizationId),
          eq(billsOfMaterials.id, parsed.bomId)
        )
      )
      .limit(1);
    if (!bom) throw new NotFoundError("Bill of Materials not found.");

    // Scenario K: Detect overlapping machine schedule
    if (parsed.machineId) {
      const existingMachineOrders = await tx
        .select({
          moNumber: manufacturingOrders.moNumber,
          plannedStartDate: manufacturingOrders.plannedStartDate,
          expectedCompletionDate: manufacturingOrders.expectedCompletionDate,
          status: manufacturingOrders.status,
        })
        .from(manufacturingOrders)
        .where(
          and(
            eq(manufacturingOrders.organizationId, ctx.organizationId),
            eq(manufacturingOrders.machineId, parsed.machineId),
            ne(manufacturingOrders.status, "cancelled"),
            ne(manufacturingOrders.status, "closed")
          )
        );
      for (const existing of existingMachineOrders) {
        if (
          isMachineScheduleOverlapping(
            parsed.plannedStartDate,
            parsed.expectedCompletionDate,
            existing.plannedStartDate,
            existing.expectedCompletionDate
          )
        ) {
          throw new ConflictError(
            `Machine scheduling conflict with ${existing.moNumber} (${existing.plannedStartDate} to ${existing.expectedCompletionDate}).`
          );
        }
      }
    }

    const comps = await tx.select().from(bomComponents).where(eq(bomComponents.bomId, bom.id));

    const seq = await reserveProductionSequence(tx, ctx.organizationId, "next_mo_seq");
    const estCost = formatScaledDecimal(
      parseScaledDecimal(bom.estimatedMaterialCost, 2) +
        parseScaledDecimal(bom.estimatedLaborCost, 2) +
        parseScaledDecimal(bom.estimatedMachineCost, 2) +
        parseScaledDecimal(bom.estimatedOverheadCost, 2),
      2
    );

    const [mo] = await tx
      .insert(manufacturingOrders)
      .values({
        organizationId: ctx.organizationId,
        moNumber: buildSequenceCode("MO", seq),
        productId: parsed.productId,
        variantId: parsed.variantId || null,
        bomId: bom.id,
        bomVersion: bom.version, // Scenario H: Lock BOM version at MO creation/approval
        planId: parsed.planId || null,
        machineId: parsed.machineId || null,
        shiftId: parsed.shiftId || null,
        assignedOperatorId: parsed.assignedOperatorId || null,
        plannedQuantity: parsed.plannedQuantity,
        priority: parsed.priority,
        plannedStartDate: parsed.plannedStartDate,
        expectedCompletionDate: parsed.expectedCompletionDate,
        sourceSalesOrderRef: parsed.sourceSalesOrderRef || null,
        estimatedCost: estCost,
        status: "draft",
        notes: parsed.notes || null,
        createdBy: ctx.user.userId,
      })
      .returning();

    for (const c of comps) {
      let invItemId = c.inventoryItemId;
      if (!invItemId) {
        const [invItem] = await tx
          .select({ id: inventoryItems.id })
          .from(inventoryItems)
          .where(
            and(
              eq(inventoryItems.organizationId, ctx.organizationId),
              eq(inventoryItems.productId, c.componentProductId)
            )
          )
          .limit(1);
        invItemId = invItem?.id ?? null;
      }
      if (!invItemId) continue;

      const reqQty = computeBomRequiredQuantity({
        plannedOutputQty: parsed.plannedQuantity,
        bomOutputQty: bom.outputQuantity,
        quantityPerOutput: c.quantityPerOutput,
        conversionToBase: c.conversionToBase,
        processLossPercent: bom.expectedProcessLossPercent,
      });

      await tx.insert(manufacturingOrderMaterials).values({
        organizationId: ctx.organizationId,
        manufacturingOrderId: mo.id,
        inventoryItemId: invItemId,
        requiredQuantity: reqQty,
      });
    }

    await tx.insert(manufacturingOrderStages).values(
      DEFAULT_STAGES.map((stageName, idx) => ({
        organizationId: ctx.organizationId,
        manufacturingOrderId: mo.id,
        stageName,
        sequenceOrder: idx + 1,
      }))
    );

    return mo;
  });

  await recordSecurityEvent({
    eventType: "factory.manufacturing.mo.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { moId: created.id, moNumber: created.moNumber },
  });
  revalidateManufacturingPaths();
  return created;
}

export async function approveAndReserveManufacturingOrder(
  ctx: FactoryContext,
  moId: string,
  warehouseId: string
) {
  const db = getDb();
  const [mo] = await db
    .select()
    .from(manufacturingOrders)
    .where(
      and(
        eq(manufacturingOrders.organizationId, ctx.organizationId),
        eq(manufacturingOrders.id, moId)
      )
    )
    .limit(1);

  if (!mo) throw new NotFoundError("Manufacturing order not found.");

  const materials = await db
    .select()
    .from(manufacturingOrderMaterials)
    .where(eq(manufacturingOrderMaterials.manufacturingOrderId, mo.id));

  const shortages: Array<{
    inventoryItemId: string;
    required: string;
    available: string;
    shortage: string;
  }> = [];

  for (const mat of materials) {
    const avail = await checkStockAvailability(ctx.organizationId, mat.inventoryItemId);
    const short = computeMaterialShortage(mat.requiredQuantity, avail.availableQuantity);
    if (parseScaledDecimal(short, 4) > BigInt(0)) {
      shortages.push({
        inventoryItemId: mat.inventoryItemId,
        required: mat.requiredQuantity,
        available: avail.availableQuantity,
        shortage: short,
      });
    }
  }

  if (shortages.length > 0) {
    await db
      .update(manufacturingOrders)
      .set({ status: "material_shortage", approvedBy: ctx.user.userId, updatedAt: new Date() })
      .where(eq(manufacturingOrders.id, mo.id));
    revalidateManufacturingPaths();
    return { status: "material_shortage" as const, shortages };
  }

  for (const mat of materials) {
    if (mat.reservationId) continue;
    const reservation = await reserveStock(ctx, {
      inventoryItemId: mat.inventoryItemId,
      warehouseId,
      quantity: mat.requiredQuantity,
      sourceModule: "manufacturing_order",
      sourceRecordId: mo.id,
      idempotencyKey: `mo_res:${mo.id}:${mat.id}`,
    });

    await db
      .update(manufacturingOrderMaterials)
      .set({
        warehouseId,
        reservationId: reservation.id,
        reservedQuantity: mat.requiredQuantity,
      })
      .where(eq(manufacturingOrderMaterials.id, mat.id));
  }

  await db
    .update(manufacturingOrders)
    .set({ status: "material_reserved", approvedBy: ctx.user.userId, updatedAt: new Date() })
    .where(eq(manufacturingOrders.id, mo.id));

  revalidateManufacturingPaths();
  return { status: "material_reserved" as const, shortages: [] };
}

export async function cancelManufacturingOrder(ctx: FactoryContext, moId: string) {
  const db = getDb();
  const [mo] = await db
    .select()
    .from(manufacturingOrders)
    .where(
      and(
        eq(manufacturingOrders.organizationId, ctx.organizationId),
        eq(manufacturingOrders.id, moId)
      )
    )
    .limit(1);
  if (!mo) throw new NotFoundError("Manufacturing order not found.");

  const materials = await db
    .select()
    .from(manufacturingOrderMaterials)
    .where(eq(manufacturingOrderMaterials.manufacturingOrderId, mo.id));

  for (const mat of materials) {
    if (mat.reservationId) {
      try {
        await releaseReservation(ctx, {
          reservationId: mat.reservationId,
          idempotencyKey: `mo_cancel_rel:${mo.id}:${mat.id}`,
        });
      } catch {
        // Already released
      }
    }
  }

  const [cancelled] = await db
    .update(manufacturingOrders)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(eq(manufacturingOrders.id, mo.id))
    .returning();

  revalidateManufacturingPaths();
  return cancelled;
}

export async function reconcileOrderMaterials(ctx: FactoryContext, input: unknown) {
  const parsed = moMaterialReconciliationSchema.parse(input);
  const db = getDb();

  for (const line of parsed.lines) {
    const [mat] = await db
      .select()
      .from(manufacturingOrderMaterials)
      .where(
        and(
          eq(manufacturingOrderMaterials.organizationId, ctx.organizationId),
          eq(manufacturingOrderMaterials.id, line.moMaterialId)
        )
      )
      .limit(1);
    if (!mat) throw new NotFoundError("MO material line not found.");

    if (
      !isMaterialReconciled({
        issued: mat.issuedQuantity,
        consumed: line.consumedQuantity,
        wasted: line.wastedQuantity,
        returned: line.returnedQuantity,
      })
    ) {
      throw new ValidationError(
        `Material reconciliation failed: consumed (${line.consumedQuantity}) + wasted (${line.wastedQuantity}) + returned (${line.returnedQuantity}) must equal issued (${mat.issuedQuantity}).`
      );
    }

    if (parseScaledDecimal(line.returnedQuantity, 4) > BigInt(0)) {
      const [item] = await db
        .select()
        .from(inventoryItems)
        .where(eq(inventoryItems.id, mat.inventoryItemId))
        .limit(1);
      if (item) {
        await postStockMovement(ctx, {
          inventoryItemId: item.id,
          warehouseId: parsed.warehouseId,
          movementType: "stock_inward",
          quantity: line.returnedQuantity,
          unitId: item.baseUnitId,
          unitCost: item.averageUnitCost,
          sourceModule: "manufacturing_return",
          sourceRecordId: parsed.manufacturingOrderId,
          reason: "Unused production material returned",
          idempotencyKey: `mo_ret:${mat.id}`,
        });
      }
    }

    await db
      .update(manufacturingOrderMaterials)
      .set({
        consumedQuantity: line.consumedQuantity,
        wastedQuantity: line.wastedQuantity,
        returnedQuantity: line.returnedQuantity,
      })
      .where(eq(manufacturingOrderMaterials.id, mat.id));
  }

  revalidateManufacturingPaths();
  return { reconciled: true };
}

export async function createProductionBatch(ctx: FactoryContext, input: unknown) {
  const parsed = createProductionBatchSchema.parse(input);
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const [mo] = await tx
      .select()
      .from(manufacturingOrders)
      .where(
        and(
          eq(manufacturingOrders.organizationId, ctx.organizationId),
          eq(manufacturingOrders.id, parsed.manufacturingOrderId)
        )
      )
      .limit(1);
    if (!mo) throw new NotFoundError("Manufacturing order not found.");

    const seq = await reserveProductionSequence(tx, ctx.organizationId, "next_prod_batch_seq");
    const [batch] = await tx
      .insert(productionBatches)
      .values({
        organizationId: ctx.organizationId,
        batchNumber: buildSequenceCode("PBAT", seq),
        manufacturingOrderId: mo.id,
        productId: mo.productId,
        variantId: mo.variantId,
        machineId: mo.machineId,
        operatorEmployeeId: mo.assignedOperatorId,
        shiftId: mo.shiftId,
        manufacturingDate: new Date().toISOString().slice(0, 10),
        rawMaterialBatchRefs: parsed.rawMaterialBatchRefs,
        plannedQuantity: parsed.plannedQuantity,
        actualOutputQuantity: parsed.actualOutputQuantity,
        wastageQuantity: parsed.wastageQuantity,
        durationMinutes: parsed.durationMinutes,
        warehouseId: parsed.warehouseId || null,
        qcStatus: "pending",
      })
      .returning();

    const newProduced = formatScaledDecimal(
      parseScaledDecimal(mo.actualProducedQuantity, 4) +
        parseScaledDecimal(parsed.actualOutputQuantity, 4),
      4
    );
    const nextMoStatus: ManufacturingOrderStatus =
      parseScaledDecimal(newProduced, 4) >= parseScaledDecimal(mo.plannedQuantity, 4)
        ? "quality_inspection"
        : "partially_completed";

    await tx
      .update(manufacturingOrders)
      .set({
        actualProducedQuantity: newProduced,
        status: nextMoStatus,
        updatedAt: new Date(),
      })
      .where(eq(manufacturingOrders.id, mo.id));

    return batch;
  });

  revalidateManufacturingPaths();
  return created;
}

export async function createQualityInspection(ctx: FactoryContext, input: unknown) {
  const parsed = createQualityInspectionSchema.parse(input);
  if (
    !isQualityInspectionReconciled({
      inspected: parsed.inspectedQuantity,
      accepted: parsed.acceptedQuantity,
      rejected: parsed.rejectedQuantity,
      rework: parsed.reworkQuantity,
    })
  ) {
    throw new ValidationError(
      "Accepted + Rejected + Rework quantities must equal Inspected quantity."
    );
  }

  const db = getDb();
  const created = await db.transaction(async (tx) => {
    const seq = await reserveProductionSequence(tx, ctx.organizationId, "next_inspection_seq");
    const [qc] = await tx
      .insert(qualityInspections)
      .values({
        organizationId: ctx.organizationId,
        inspectionNumber: buildSequenceCode("QC", seq),
        manufacturingOrderId: parsed.manufacturingOrderId,
        productionBatchId: parsed.productionBatchId,
        inspectedQuantity: parsed.inspectedQuantity,
        acceptedQuantity: parsed.acceptedQuantity,
        rejectedQuantity: parsed.rejectedQuantity,
        reworkQuantity: parsed.reworkQuantity,
        defectCategories: parsed.defectCategories,
        inspectorUserId: ctx.user.userId,
        inspectionDate: new Date().toISOString().slice(0, 10),
        decision: parsed.decision,
        notes: parsed.notes || null,
      })
      .returning();

    await tx
      .update(productionBatches)
      .set({
        acceptedQuantity: parsed.acceptedQuantity,
        rejectedQuantity: parsed.rejectedQuantity,
        reworkQuantity: parsed.reworkQuantity,
        qcStatus: parsed.decision,
      })
      .where(eq(productionBatches.id, parsed.productionBatchId));

    if (parseScaledDecimal(parsed.reworkQuantity, 4) > BigInt(0)) {
      const rwSeq = await reserveProductionSequence(tx, ctx.organizationId, "next_rework_seq");
      await tx.insert(reworkRecords).values({
        organizationId: ctx.organizationId,
        reworkNumber: buildSequenceCode("RWK", rwSeq),
        manufacturingOrderId: parsed.manufacturingOrderId,
        productionBatchId: parsed.productionBatchId,
        qualityInspectionId: qc.id,
        reworkQuantity: parsed.reworkQuantity,
        status: "pending",
      });
    }

    return qc;
  });

  revalidateManufacturingPaths();
  return created;
}

export async function completeRework(ctx: FactoryContext, input: unknown) {
  const parsed = completeReworkSchema.parse(input);
  const db = getDb();

  const updated = await db.transaction(async (tx) => {
    const [rw] = await tx
      .select()
      .from(reworkRecords)
      .where(
        and(
          eq(reworkRecords.organizationId, ctx.organizationId),
          eq(reworkRecords.id, parsed.reworkId)
        )
      )
      .limit(1);
    if (!rw) throw new NotFoundError("Rework record not found.");
    if (rw.status === "completed") throw new ConflictError("Rework is already completed.");

    const acc4 = parseScaledDecimal(parsed.completedAcceptedQuantity, 4);
    const rej4 = parseScaledDecimal(parsed.completedRejectedQuantity, 4);
    const req4 = parseScaledDecimal(rw.reworkQuantity, 4);
    if (acc4 + rej4 !== req4) {
      throw new ValidationError("Completed accepted + rejected must equal rework quantity.");
    }

    const [done] = await tx
      .update(reworkRecords)
      .set({
        completedAcceptedQuantity: parsed.completedAcceptedQuantity,
        completedRejectedQuantity: parsed.completedRejectedQuantity,
        reworkCost: parsed.reworkCost,
        status: "completed",
      })
      .where(eq(reworkRecords.id, rw.id))
      .returning();

    return done;
  });

  revalidateManufacturingPaths();
  return updated;
}

export async function recordManufacturingWastage(ctx: FactoryContext, input: unknown) {
  const parsed = recordWastageSchema.parse(input);
  const db = getDb();

  const [item] = await db
    .select()
    .from(inventoryItems)
    .where(eq(inventoryItems.id, parsed.inventoryItemId))
    .limit(1);
  if (!item) throw new NotFoundError("Inventory item not found.");

  const created = await db.transaction(async (tx) => {
    const seq = await reserveProductionSequence(tx, ctx.organizationId, "next_wastage_seq");
    const costImpact = formatScaledDecimal(
      (parseScaledDecimal(parsed.quantity, 4) * parseScaledDecimal(item.averageUnitCost, 4)) /
        BigInt(1000000),
      2
    );
    const [w] = await tx
      .insert(manufacturingWastage)
      .values({
        organizationId: ctx.organizationId,
        wastageNumber: buildSequenceCode("WST", seq),
        manufacturingOrderId: parsed.manufacturingOrderId,
        productionBatchId: parsed.productionBatchId || null,
        inventoryItemId: parsed.inventoryItemId,
        wastageType: parsed.wastageType,
        quantity: parsed.quantity,
        unitId: parsed.unitId,
        costImpact,
        recoverableValue: parsed.recoverableValue,
        reason: parsed.reason,
        approvalStatus: "approved",
        approvedBy: ctx.user.userId,
        createdBy: ctx.user.userId,
      })
      .returning();
    return w;
  });

  revalidateManufacturingPaths();
  return created;
}

export async function receiveFinishedGoods(ctx: FactoryContext, input: unknown) {
  const parsed = receiveFinishedGoodsSchema.parse(input);
  const db = getDb();

  const existing = await db
    .select()
    .from(finishedGoodsReceipts)
    .where(
      and(
        eq(finishedGoodsReceipts.organizationId, ctx.organizationId),
        eq(finishedGoodsReceipts.idempotencyKey, parsed.idempotencyKey)
      )
    )
    .limit(1);
  if (existing[0]) {
    return existing[0];
  }

  const [qc] = await db
    .select()
    .from(qualityInspections)
    .where(
      and(
        eq(qualityInspections.organizationId, ctx.organizationId),
        eq(qualityInspections.id, parsed.qualityInspectionId)
      )
    )
    .limit(1);
  if (!qc) throw new NotFoundError("Quality inspection not found.");
  if (qc.decision !== "passed" && qc.decision !== "partially_passed") {
    throw new ValidationError("Finished goods can only be received after QC approval.");
  }

  const [mo] = await db
    .select()
    .from(manufacturingOrders)
    .where(eq(manufacturingOrders.id, parsed.manufacturingOrderId))
    .limit(1);
  if (!mo) throw new NotFoundError("Manufacturing order not found.");

  const [fgItem] = await db
    .select()
    .from(inventoryItems)
    .where(
      and(
        eq(inventoryItems.organizationId, ctx.organizationId),
        eq(inventoryItems.productId, mo.productId)
      )
    )
    .limit(1);
  if (!fgItem) {
    throw new ValidationError(
      "Finished product must be enabled in Inventory Items before receipt."
    );
  }

  const totalCostPaise =
    parseScaledDecimal(parsed.laborCost, 2) +
    parseScaledDecimal(parsed.machineCost, 2) +
    parseScaledDecimal(parsed.electricityCost, 2) +
    parseScaledDecimal(parsed.overheadCost, 2);
  const totalCostStr = formatScaledDecimal(totalCostPaise, 2);
  const { unitCost } = computeUnitProductionCost({
    totalAllocableCost: totalCostStr,
    acceptedOutputQty: qc.acceptedQuantity,
  });

  const mov = await postStockMovement(ctx, {
    inventoryItemId: fgItem.id,
    warehouseId: parsed.warehouseId,
    movementType: "stock_inward",
    quantity: qc.acceptedQuantity,
    unitId: fgItem.baseUnitId,
    unitCost,
    sourceModule: "manufacturing_fg_receipt",
    sourceRecordId: parsed.productionBatchId,
    reason: `FG receipt for ${mo.moNumber}`,
    idempotencyKey: `fg_mov:${parsed.idempotencyKey}`,
  });

  const receipt = await db.transaction(async (tx) => {
    const seq = await reserveProductionSequence(tx, ctx.organizationId, "next_fg_receipt_seq");
    const [fg] = await tx
      .insert(finishedGoodsReceipts)
      .values({
        organizationId: ctx.organizationId,
        receiptNumber: buildSequenceCode("FGR", seq),
        manufacturingOrderId: mo.id,
        productionBatchId: parsed.productionBatchId,
        qualityInspectionId: qc.id,
        warehouseId: parsed.warehouseId,
        inventoryBatchId: mov.batchId,
        inventoryMovementId: mov.id,
        acceptedQuantity: qc.acceptedQuantity,
        actualUnitCost: unitCost,
        totalCost: totalCostStr,
        idempotencyKey: parsed.idempotencyKey,
        createdBy: ctx.user.userId,
      })
      .returning();

    await tx.insert(manufacturingCostRecords).values({
      organizationId: ctx.organizationId,
      manufacturingOrderId: mo.id,
      productionBatchId: parsed.productionBatchId,
      laborCost: parsed.laborCost,
      machineCost: parsed.machineCost,
      electricityCost: parsed.electricityCost,
      overheadCost: parsed.overheadCost,
      totalBatchCost: totalCostStr,
      acceptedOutputQuantity: qc.acceptedQuantity,
      actualCostPerUnit: unitCost,
    });

    const newAcc = formatScaledDecimal(
      parseScaledDecimal(mo.acceptedQuantity, 4) + parseScaledDecimal(qc.acceptedQuantity, 4),
      4
    );
    await tx
      .update(manufacturingOrders)
      .set({
        acceptedQuantity: newAcc,
        actualCost: totalCostStr,
        status:
          parseScaledDecimal(newAcc, 4) >= parseScaledDecimal(mo.plannedQuantity, 4)
            ? "finished_goods_received"
            : "partially_completed",
        updatedAt: new Date(),
      })
      .where(eq(manufacturingOrders.id, mo.id));

    return fg;
  });

  revalidateManufacturingPaths();
  return receipt;
}
