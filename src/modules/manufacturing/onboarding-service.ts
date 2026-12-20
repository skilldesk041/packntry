import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import { postJournalEntry } from "@/modules/manufacturing/finance-service";
import {
  computeReadinessSummary,
  parseSafeCsv,
  validateImportRows,
  type ReadinessItem,
} from "@/modules/manufacturing/onboarding-math";
import { formatScaledDecimal, parseScaledDecimal } from "@/modules/manufacturing/purchase-math";
import { recordSecurityEvent } from "@/server/auth/audit";
import { getDb } from "@/server/db/client";
import {
  billsOfMaterials,
  bulkImportBatches,
  cmsPages,
  customers,
  employeeAttendanceRecords,
  employeeShiftAssignments,
  factoryDepartments,
  factoryEmployees,
  factoryProfiles,
  integrationConfigs,
  inventoryBalances,
  inventoryItems,
  inventoryMovements,
  measurementUnits,
  openingBalanceBatches,
  productionMachines,
  productionShifts,
  products,
  serviceAreas,
  staffOnboardingProgress,
  suppliers,
  taxConfigurations,
  warehouses,
} from "@/server/db/schema";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import {
  assignShiftSchema,
  bulkImportRequestSchema,
  postOpeningFinanceSchema,
  postOpeningInventorySchema,
  recordAttendanceSchema,
  updateOnboardingChecklistSchema,
} from "@/validations/onboarding";

async function countForOrg(
  table:
    | typeof factoryProfiles
    | typeof factoryDepartments
    | typeof factoryEmployees
    | typeof productionShifts
    | typeof productionMachines
    | typeof products
    | typeof measurementUnits
    | typeof billsOfMaterials
    | typeof warehouses
    | typeof suppliers
    | typeof customers
    | typeof taxConfigurations
    | typeof serviceAreas
    | typeof inventoryItems,
  organizationId: string
): Promise<number> {
  const db = getDb();
  const [row] = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(table)
    .where(eq(table.organizationId, organizationId));
  return row?.cnt ?? 0;
}

export async function getOperationalReadiness(organizationId: string) {
  const db = getDb();
  const [
    profileCount,
    deptCount,
    empCount,
    shiftCount,
    machineCount,
    productCount,
    unitCount,
    bomCount,
    warehouseCount,
    supplierCount,
    customerCount,
    taxCount,
    serviceAreaCount,
    invItemCount,
    openingInvBatches,
    openingFinBatches,
    cmsCount,
    integrationsCount,
  ] = await Promise.all([
    countForOrg(factoryProfiles, organizationId),
    countForOrg(factoryDepartments, organizationId),
    countForOrg(factoryEmployees, organizationId),
    countForOrg(productionShifts, organizationId),
    countForOrg(productionMachines, organizationId),
    countForOrg(products, organizationId),
    countForOrg(measurementUnits, organizationId),
    countForOrg(billsOfMaterials, organizationId),
    countForOrg(warehouses, organizationId),
    countForOrg(suppliers, organizationId),
    countForOrg(customers, organizationId),
    countForOrg(taxConfigurations, organizationId),
    countForOrg(serviceAreas, organizationId),
    countForOrg(inventoryItems, organizationId),
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(openingBalanceBatches)
      .where(
        and(
          eq(openingBalanceBatches.organizationId, organizationId),
          eq(openingBalanceBatches.batchType, "opening_inventory")
        )
      ),
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(openingBalanceBatches)
      .where(
        and(
          eq(openingBalanceBatches.organizationId, organizationId),
          eq(openingBalanceBatches.batchType, "opening_finance")
        )
      ),
    db.select({ cnt: sql<number>`count(*)::int` }).from(cmsPages),
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(integrationConfigs)
      .where(eq(integrationConfigs.status, "configured")),
  ]);

  const items: ReadinessItem[] = [
    {
      key: "factory_profile",
      label: "Factory Profile & Business Info",
      required: true,
      completed: profileCount > 0,
      count: profileCount,
      href: "/factory/settings",
    },
    {
      key: "departments",
      label: "Factory Departments",
      required: true,
      completed: deptCount > 0,
      count: deptCount,
      href: "/factory/departments",
    },
    {
      key: "employees",
      label: "Employee & Staff Onboarding",
      required: true,
      completed: empCount > 0,
      count: empCount,
      href: "/factory/employees",
    },
    {
      key: "shifts",
      label: "Work Shifts & Attendance",
      required: false,
      completed: shiftCount > 0,
      count: shiftCount,
      href: "/factory/attendance",
    },
    {
      key: "machines",
      label: "Machine & Equipment Setup",
      required: false,
      completed: machineCount > 0,
      count: machineCount,
      href: "/factory/manufacturing/machines",
    },
    {
      key: "units",
      label: "Units of Measurement & Packaging",
      required: true,
      completed: unitCount > 0,
      count: unitCount,
      href: "/factory/products/units",
    },
    {
      key: "products",
      label: "Product Master Catalogue",
      required: true,
      completed: productCount > 0,
      count: productCount,
      href: "/factory/products",
    },
    {
      key: "inventory_items",
      label: "Raw Materials & Stock Items",
      required: true,
      completed: invItemCount > 0,
      count: invItemCount,
      href: "/factory/inventory/items",
    },
    {
      key: "boms",
      label: "Bills of Materials (BOM)",
      required: false,
      completed: bomCount > 0,
      count: bomCount,
      href: "/factory/manufacturing/boms",
    },
    {
      key: "warehouses",
      label: "Warehouse & Storage Setup",
      required: true,
      completed: warehouseCount > 0,
      count: warehouseCount,
      href: "/factory/warehouse",
    },
    {
      key: "opening_inventory",
      label: "Opening Inventory Migration",
      required: false,
      completed: (openingInvBatches[0]?.cnt ?? 0) > 0,
      count: openingInvBatches[0]?.cnt ?? 0,
      href: "/factory/opening-balances",
    },
    {
      key: "opening_finance",
      label: "Opening Financial Balances",
      required: false,
      completed: (openingFinBatches[0]?.cnt ?? 0) > 0,
      count: openingFinBatches[0]?.cnt ?? 0,
      href: "/factory/opening-balances",
    },
    {
      key: "suppliers",
      label: "Supplier Onboarding",
      required: false,
      completed: supplierCount > 0,
      count: supplierCount,
      href: "/factory/purchase/suppliers",
    },
    {
      key: "customers",
      label: "Customer & Distributor Records",
      required: false,
      completed: customerCount > 0,
      count: customerCount,
      href: "/factory/customers",
    },
    {
      key: "tax_config",
      label: "GST & Tax Configuration",
      required: true,
      completed: taxCount > 0,
      count: taxCount,
      href: "/factory/accounts/tax",
    },
    {
      key: "shipping_areas",
      label: "Delivery Service Areas",
      required: false,
      completed: serviceAreaCount > 0,
      count: serviceAreaCount,
      href: "/factory/logistics/service-areas",
    },
    {
      key: "website_cms",
      label: "Public Website & Store Setup",
      required: false,
      completed: (cmsCount[0]?.cnt ?? 0) > 0,
      count: cmsCount[0]?.cnt ?? 0,
      href: "/su/website",
    },
    {
      key: "integrations",
      label: "Payment & Notification Integrations",
      required: false,
      completed: (integrationsCount[0]?.cnt ?? 0) > 0,
      count: integrationsCount[0]?.cnt ?? 0,
      href: "/su/integrations",
    },
  ];

  return {
    items,
    summary: computeReadinessSummary(items),
  };
}

export async function listAttendanceAndShifts(ctx: FactoryContext) {
  const db = getDb();
  const [employees, shifts, assignments, records] = await Promise.all([
    db
      .select({
        id: factoryEmployees.id,
        employeeCode: factoryEmployees.employeeCode,
        fullName: factoryEmployees.fullName,
      })
      .from(factoryEmployees)
      .where(eq(factoryEmployees.organizationId, ctx.organizationId)),
    db
      .select()
      .from(productionShifts)
      .where(eq(productionShifts.organizationId, ctx.organizationId)),
    db
      .select()
      .from(employeeShiftAssignments)
      .where(eq(employeeShiftAssignments.organizationId, ctx.organizationId))
      .orderBy(desc(employeeShiftAssignments.createdAt))
      .limit(100),
    db
      .select()
      .from(employeeAttendanceRecords)
      .where(eq(employeeAttendanceRecords.organizationId, ctx.organizationId))
      .orderBy(desc(employeeAttendanceRecords.attendanceDate))
      .limit(100),
  ]);

  return { employees, shifts, assignments, records };
}

export async function assignEmployeeShift(ctx: FactoryContext, input: unknown) {
  const parsed = assignShiftSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid shift assignment.");
  }
  const data = parsed.data;
  const db = getDb();

  const [row] = await db
    .insert(employeeShiftAssignments)
    .values({
      organizationId: ctx.organizationId,
      employeeId: data.employeeId,
      shiftId: data.shiftId,
      effectiveFrom: data.effectiveFrom,
      effectiveTo: data.effectiveTo ?? null,
      isActive: true,
    })
    .returning();

  revalidatePath("/factory/attendance");
  return row;
}

export async function recordEmployeeAttendance(ctx: FactoryContext, input: unknown) {
  const parsed = recordAttendanceSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid attendance payload.");
  }
  const data = parsed.data;
  const db = getDb();

  const [existing] = await db
    .select()
    .from(employeeAttendanceRecords)
    .where(
      and(
        eq(employeeAttendanceRecords.organizationId, ctx.organizationId),
        eq(employeeAttendanceRecords.employeeId, data.employeeId),
        eq(employeeAttendanceRecords.attendanceDate, data.attendanceDate)
      )
    )
    .limit(1);

  if (existing) {
    const [updated] = await db
      .update(employeeAttendanceRecords)
      .set({
        shiftId: data.shiftId ?? existing.shiftId,
        status: data.status,
        checkInAt: data.checkInAt ?? existing.checkInAt,
        checkOutAt: data.checkOutAt ?? existing.checkOutAt,
        overtimeMinutes: data.overtimeMinutes,
        correctionReason: data.correctionReason ?? existing.correctionReason,
        approvalStatus: data.approvalStatus,
        approvedBy: data.approvalStatus === "approved" ? ctx.user.userId : null,
        notes: data.notes ?? existing.notes,
        updatedAt: new Date(),
      })
      .where(eq(employeeAttendanceRecords.id, existing.id))
      .returning();

    revalidatePath("/factory/attendance");
    return updated;
  }

  const [created] = await db
    .insert(employeeAttendanceRecords)
    .values({
      organizationId: ctx.organizationId,
      employeeId: data.employeeId,
      shiftId: data.shiftId ?? null,
      attendanceDate: data.attendanceDate,
      status: data.status,
      checkInAt: data.checkInAt ?? null,
      checkOutAt: data.checkOutAt ?? null,
      overtimeMinutes: data.overtimeMinutes,
      correctionReason: data.correctionReason ?? null,
      approvalStatus: data.approvalStatus,
      approvedBy: data.approvalStatus === "approved" ? ctx.user.userId : null,
      notes: data.notes ?? null,
    })
    .returning();

  revalidatePath("/factory/attendance");
  return created;
}

export async function listImportBatches(ctx: FactoryContext) {
  const db = getDb();
  return db
    .select()
    .from(bulkImportBatches)
    .where(eq(bulkImportBatches.organizationId, ctx.organizationId))
    .orderBy(desc(bulkImportBatches.createdAt))
    .limit(50);
}

export async function processBulkImport(ctx: FactoryContext, input: unknown) {
  const parsed = bulkImportRequestSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid bulk import request.");
  }
  const data = parsed.data;
  const db = getDb();

  if (!data.dryRun) {
    const [existing] = await db
      .select()
      .from(bulkImportBatches)
      .where(
        and(
          eq(bulkImportBatches.organizationId, ctx.organizationId),
          eq(bulkImportBatches.idempotencyKey, data.idempotencyKey)
        )
      )
      .limit(1);

    if (existing) {
      return { deduplicated: true, batch: existing, previewRows: [] };
    }
  }

  const parsedCsv = parseSafeCsv(data.csvContent);
  const validation = validateImportRows(data.importType, parsedCsv.rows);
  const combinedErrors = [...parsedCsv.errors, ...validation.errors];

  if (data.dryRun) {
    return {
      deduplicated: false,
      dryRun: true,
      totalRows: parsedCsv.rows.length,
      validRows: validation.validRows.length,
      errorRows: combinedErrors.length,
      errors: combinedErrors,
      previewRows: validation.validRows.slice(0, 20),
    };
  }

  const status =
    combinedErrors.length > 0 && data.duplicatePolicy === "reject" ? "failed" : "completed";
  const importedRows = status === "failed" ? 0 : validation.validRows.length;

  const [batch] = await db
    .insert(bulkImportBatches)
    .values({
      organizationId: ctx.organizationId,
      importType: data.importType,
      fileName: data.fileName,
      duplicatePolicy: data.duplicatePolicy,
      status,
      totalRows: parsedCsv.rows.length,
      validRows: validation.validRows.length,
      importedRows,
      skippedRows: validation.duplicateCount,
      errorRows: combinedErrors.length,
      errorReport: combinedErrors.slice(0, 200),
      idempotencyKey: data.idempotencyKey,
      createdBy: ctx.user.userId,
    })
    .returning();

  await recordSecurityEvent({
    eventType: "onboarding.bulk_import",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: batch.id,
    outcome: status === "completed" ? "success" : "failure",
    metadata: { importType: data.importType, totalRows: parsedCsv.rows.length, importedRows },
  });

  revalidatePath("/factory/imports");
  return {
    deduplicated: false,
    dryRun: false,
    batch,
    previewRows: validation.validRows.slice(0, 20),
  };
}

export async function listOpeningBatches(ctx: FactoryContext) {
  const db = getDb();
  const [batches, items, whs] = await Promise.all([
    db
      .select()
      .from(openingBalanceBatches)
      .where(eq(openingBalanceBatches.organizationId, ctx.organizationId))
      .orderBy(desc(openingBalanceBatches.createdAt))
      .limit(50),
    db
      .select({ id: inventoryItems.id, sku: inventoryItems.sku, name: inventoryItems.sku })
      .from(inventoryItems)
      .where(eq(inventoryItems.organizationId, ctx.organizationId))
      .limit(100),
    db
      .select({ id: warehouses.id, code: warehouses.code, name: warehouses.name })
      .from(warehouses)
      .where(eq(warehouses.organizationId, ctx.organizationId))
      .limit(50),
  ]);
  return { batches, items, warehouses: whs };
}

export async function postOpeningInventoryMigration(ctx: FactoryContext, input: unknown) {
  const parsed = postOpeningInventorySchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid opening inventory.");
  }
  const data = parsed.data;
  const db = getDb();

  const batch = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(openingBalanceBatches)
      .where(
        and(
          eq(openingBalanceBatches.organizationId, ctx.organizationId),
          eq(openingBalanceBatches.batchType, "opening_inventory"),
          eq(openingBalanceBatches.idempotencyKey, data.idempotencyKey)
        )
      )
      .limit(1);

    if (existing) {
      throw new ConflictError(
        "Opening inventory batch with this idempotency key was already posted."
      );
    }

    let totalValueScaled2 = BigInt(0);
    for (const line of data.lines) {
      const [item] = await tx
        .select()
        .from(inventoryItems)
        .where(
          and(
            eq(inventoryItems.id, line.inventoryItemId),
            eq(inventoryItems.organizationId, ctx.organizationId)
          )
        )
        .limit(1);

      if (!item) {
        throw new NotFoundError(`Inventory item ${line.inventoryItemId} not found.`);
      }

      const qtyScaled4 = parseScaledDecimal(line.quantity, 4);
      const costScaled2 = parseScaledDecimal(line.unitCost, 2);
      totalValueScaled2 += (qtyScaled4 * costScaled2 + BigInt(5000)) / BigInt(10000);

      const [bal] = await tx
        .select()
        .from(inventoryBalances)
        .where(
          and(
            eq(inventoryBalances.organizationId, ctx.organizationId),
            eq(inventoryBalances.inventoryItemId, line.inventoryItemId),
            eq(inventoryBalances.warehouseId, line.warehouseId)
          )
        )
        .limit(1);

      let prevAvail = "0.0000";
      let nextAvail = line.quantity;
      if (bal) {
        prevAvail = bal.availableQuantity;
        nextAvail = formatScaledDecimal(
          parseScaledDecimal(bal.availableQuantity, 4) + qtyScaled4,
          4
        );
        await tx
          .update(inventoryBalances)
          .set({ availableQuantity: nextAvail, updatedAt: new Date() })
          .where(eq(inventoryBalances.id, bal.id));
      } else {
        await tx.insert(inventoryBalances).values({
          organizationId: ctx.organizationId,
          inventoryItemId: line.inventoryItemId,
          warehouseId: line.warehouseId,
          availableQuantity: line.quantity,
        });
      }

      await tx.insert(inventoryMovements).values({
        organizationId: ctx.organizationId,
        movementReference: `OPEN-${data.effectiveDate}-${item.sku}`,
        inventoryItemId: line.inventoryItemId,
        warehouseId: line.warehouseId,
        movementType: "opening_stock",
        quantity: line.quantity,
        baseQuantity: line.quantity,
        previousBalance: prevAvail,
        resultingBalance: nextAvail,
        sourceModule: "opening_balance",
        unitId: item.baseUnitId,
        notes: data.notes ?? "Opening inventory migration",
      });
    }

    const [created] = await tx
      .insert(openingBalanceBatches)
      .values({
        organizationId: ctx.organizationId,
        batchType: "opening_inventory",
        effectiveDate: data.effectiveDate,
        status: "posted",
        recordCount: data.lines.length,
        totalValue: formatScaledDecimal(totalValueScaled2, 2),
        notes: data.notes ?? null,
        idempotencyKey: data.idempotencyKey,
        approvedBy: ctx.user.userId,
      })
      .returning();

    return created;
  });

  revalidatePath("/factory/opening-balances");
  revalidatePath("/factory/inventory");
  revalidatePath("/factory/setup");
  return batch;
}

export async function postOpeningFinanceMigration(ctx: FactoryContext, input: unknown) {
  const parsed = postOpeningFinanceSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid opening finance entry.");
  }
  const data = parsed.data;
  const db = getDb();

  const [existing] = await db
    .select()
    .from(openingBalanceBatches)
    .where(
      and(
        eq(openingBalanceBatches.organizationId, ctx.organizationId),
        eq(openingBalanceBatches.batchType, "opening_finance"),
        eq(openingBalanceBatches.idempotencyKey, data.idempotencyKey)
      )
    )
    .limit(1);

  if (existing) {
    throw new ConflictError("Opening financial balance batch already posted.");
  }

  const journal = await postJournalEntry(ctx, {
    entryDate: data.effectiveDate,
    referenceType: "opening_balance",
    description: data.notes ?? `Opening financial balances (${data.effectiveDate})`,
    idempotencyKey: `open_fin_${data.idempotencyKey}`,
    lines: data.lines,
  });

  const [batch] = await db
    .insert(openingBalanceBatches)
    .values({
      organizationId: ctx.organizationId,
      batchType: "opening_finance",
      effectiveDate: data.effectiveDate,
      status: "posted",
      recordCount: data.lines.length,
      totalValue: journal.totalDebit,
      postedJournalEntryId: journal.id,
      notes: data.notes ?? null,
      idempotencyKey: data.idempotencyKey,
      approvedBy: ctx.user.userId,
    })
    .returning();

  revalidatePath("/factory/opening-balances");
  revalidatePath("/factory/accounts");
  revalidatePath("/factory/setup");
  return { batch, journal };
}

export async function getStaffOnboardingState(ctx: FactoryContext) {
  const db = getDb();
  const [row] = await db
    .select()
    .from(staffOnboardingProgress)
    .where(
      and(
        eq(staffOnboardingProgress.organizationId, ctx.organizationId),
        eq(staffOnboardingProgress.userId, ctx.user.userId)
      )
    )
    .limit(1);

  return (
    row ?? {
      organizationId: ctx.organizationId,
      userId: ctx.user.userId,
      roleCode: "factory_staff",
      dismissed: false,
      completedSteps: [] as string[],
      trainingModeAcknowledged: false,
    }
  );
}

export async function updateStaffOnboardingState(ctx: FactoryContext, input: unknown) {
  const parsed = updateOnboardingChecklistSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid checklist update.");
  }
  const data = parsed.data;
  const db = getDb();

  const [existing] = await db
    .select()
    .from(staffOnboardingProgress)
    .where(
      and(
        eq(staffOnboardingProgress.organizationId, ctx.organizationId),
        eq(staffOnboardingProgress.userId, ctx.user.userId)
      )
    )
    .limit(1);

  if (existing) {
    const [updated] = await db
      .update(staffOnboardingProgress)
      .set({
        roleCode: data.roleCode,
        dismissed: data.dismissed ?? existing.dismissed,
        completedSteps: data.completedSteps ?? existing.completedSteps,
        trainingModeAcknowledged:
          data.trainingModeAcknowledged ?? existing.trainingModeAcknowledged,
        updatedAt: new Date(),
      })
      .where(eq(staffOnboardingProgress.id, existing.id))
      .returning();

    revalidatePath("/factory/training");
    return updated;
  }

  const [created] = await db
    .insert(staffOnboardingProgress)
    .values({
      organizationId: ctx.organizationId,
      userId: ctx.user.userId,
      roleCode: data.roleCode,
      dismissed: data.dismissed ?? false,
      completedSteps: data.completedSteps ?? [],
      trainingModeAcknowledged: data.trainingModeAcknowledged ?? false,
    })
    .returning();

  revalidatePath("/factory/training");
  return created;
}
