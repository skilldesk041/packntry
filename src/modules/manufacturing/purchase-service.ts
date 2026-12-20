import "server-only";
import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import {
  buildPoNumber,
  buildSequenceCode,
  computeNormalizedBaseUnitCost,
  computePoLineAmounts,
  computePoTotals,
  evaluateThreeWayMatch,
  formatScaledDecimal,
  isPoDeliveryOverdue,
  parseScaledDecimal,
  validateGstin,
} from "@/modules/manufacturing/purchase-math";
import { recordSecurityEvent } from "@/server/auth/audit";
import { getDb } from "@/server/db/client";
import {
  goodsReceiptLines,
  goodsReceipts,
  invoiceReceiptAllocations,
  measurementUnits,
  procurementDiscrepancies,
  products,
  productVariants,
  purchaseOrderLines,
  purchaseOrderRevisions,
  purchaseOrders,
  purchaseRequisitionLines,
  purchaseRequisitions,
  purchaseReturnLines,
  purchaseReturns,
  purchaseRfqSuppliers,
  purchaseRfqs,
  supplierAddresses,
  supplierContacts,
  supplierInvoiceLines,
  supplierInvoices,
  supplierMaterials,
  supplierQuotationLines,
  supplierQuotations,
  suppliers,
  taxMasters,
  type PurchaseOrderStatus,
  type RequisitionStatus,
  type SupplierStatus,
} from "@/server/db/schema";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import {
  createDiscrepancySchema,
  createGrnSchema,
  createPurchaseOrderSchema,
  createPurchaseReturnSchema,
  createQuotationSchema,
  createRequisitionSchema,
  createRfqSchema,
  createSupplierInvoiceSchema,
  createSupplierSchema,
  resolveDiscrepancySchema,
  selectQuotationSchema,
  supplierMaterialLinkSchema,
  updatePoStatusSchema,
  updateRequisitionStatusSchema,
  updateSupplierSchema,
} from "@/validations/purchase";

type DbTx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

async function reserveFactorySequence(
  tx: DbTx,
  organizationId: string,
  column:
    | "next_supplier_seq"
    | "next_requisition_seq"
    | "next_rfq_seq"
    | "next_po_seq"
    | "next_grn_seq"
    | "next_return_seq"
): Promise<{ seq: number; supplierPrefix: string }> {
  const result = await tx.execute<{
    id: string;
    supplier_code_prefix: string;
    seq_val: number;
  }>(sql`
    SELECT id, supplier_code_prefix, ${sql.raw(column)} AS seq_val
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

  return {
    seq: Number(row.seq_val),
    supplierPrefix: row.supplier_code_prefix || "SUP",
  };
}

function revalidatePurchasePaths() {
  revalidatePath("/factory/purchase");
  revalidatePath("/factory/purchase/suppliers");
  revalidatePath("/factory/purchase/materials");
  revalidatePath("/factory/purchase/requisitions");
  revalidatePath("/factory/purchase/rfq");
  revalidatePath("/factory/purchase/quotations");
  revalidatePath("/factory/purchase/comparison");
  revalidatePath("/factory/purchase/orders");
  revalidatePath("/factory/purchase/receipts");
  revalidatePath("/factory/purchase/returns");
  revalidatePath("/factory/purchase/bills");
  revalidatePath("/factory/purchase/approvals");
  revalidatePath("/factory/purchase/reports");
}

export async function getPurchaseDashboardSummary(organizationId: string) {
  const db = getDb();
  const [supplierRows, reqRows, quotRows, poRows, returnRows, invoiceRows, discrepancyRows] =
    await Promise.all([
      db
        .select({ status: suppliers.status })
        .from(suppliers)
        .where(eq(suppliers.organizationId, organizationId)),
      db
        .select({ status: purchaseRequisitions.status })
        .from(purchaseRequisitions)
        .where(eq(purchaseRequisitions.organizationId, organizationId)),
      db
        .select({ status: supplierQuotations.status })
        .from(supplierQuotations)
        .where(eq(supplierQuotations.organizationId, organizationId)),
      db
        .select({
          status: purchaseOrders.status,
          grandTotal: purchaseOrders.grandTotal,
          expectedDeliveryDate: purchaseOrders.expectedDeliveryDate,
        })
        .from(purchaseOrders)
        .where(eq(purchaseOrders.organizationId, organizationId)),
      db
        .select({ status: purchaseReturns.status })
        .from(purchaseReturns)
        .where(eq(purchaseReturns.organizationId, organizationId)),
      db
        .select({
          totalAmount: supplierInvoices.totalAmount,
          matchStatus: supplierInvoices.matchStatus,
          status: supplierInvoices.status,
        })
        .from(supplierInvoices)
        .where(eq(supplierInvoices.organizationId, organizationId)),
      db
        .select({ status: procurementDiscrepancies.status })
        .from(procurementDiscrepancies)
        .where(eq(procurementDiscrepancies.organizationId, organizationId)),
    ]);

  let approvedPoCommitmentPaise = BigInt(0);
  let openPoCount = 0;
  let awaitingApprovalPoCount = 0;
  let partiallyReceivedCount = 0;
  let fullyReceivedCount = 0;
  let overdueDeliveryCount = 0;

  for (const po of poRows) {
    if (po.status === "pending_approval") {
      awaitingApprovalPoCount += 1;
    }
    if (
      po.status === "approved" ||
      po.status === "sent" ||
      po.status === "acknowledged" ||
      po.status === "partially_received"
    ) {
      openPoCount += 1;
    }
    if (po.status === "partially_received") {
      partiallyReceivedCount += 1;
    }
    if (po.status === "fully_received" || po.status === "closed") {
      fullyReceivedCount += 1;
    }
    if (po.status !== "draft" && po.status !== "cancelled") {
      approvedPoCommitmentPaise += parseScaledDecimal(po.grandTotal, 2);
    }
    if (isPoDeliveryOverdue(po.expectedDeliveryDate, po.status)) {
      overdueDeliveryCount += 1;
    }
  }

  let recordedInvoicePaise = BigInt(0);
  let mismatchInvoiceCount = 0;
  for (const inv of invoiceRows) {
    if (inv.status !== "cancelled") {
      recordedInvoicePaise += parseScaledDecimal(inv.totalAmount, 2);
    }
    if (inv.matchStatus !== "matched" && inv.matchStatus !== "not_checked") {
      mismatchInvoiceCount += 1;
    }
  }

  return {
    totalSuppliers: supplierRows.filter((s) => s.status !== "archived").length,
    activeSuppliers: supplierRows.filter((s) => s.status === "active" || s.status === "approved")
      .length,
    approvedSuppliers: supplierRows.filter((s) => s.status === "approved" || s.status === "active")
      .length,
    pendingSupplierApprovals: supplierRows.filter((s) => s.status === "pending_approval").length,
    openRequisitions: reqRows.filter((r) =>
      ["draft", "pending_approval", "approved", "partially_converted"].includes(r.status)
    ).length,
    pendingQuotations: quotRows.filter((q) =>
      ["received", "under_review", "shortlisted"].includes(q.status)
    ).length,
    awaitingApprovalPos: awaitingApprovalPoCount,
    openPurchaseOrders: openPoCount,
    partiallyReceivedOrders: partiallyReceivedCount,
    fullyReceivedOrders: fullyReceivedCount,
    overdueDeliveries: overdueDeliveryCount,
    purchaseReturnsCount: returnRows.filter((r) => r.status !== "cancelled").length,
    approvedPoCommitmentValue: formatScaledDecimal(approvedPoCommitmentPaise, 2),
    recordedSupplierInvoiceValue: formatScaledDecimal(recordedInvoicePaise, 2),
    mismatchInvoices: mismatchInvoiceCount,
    openDiscrepancies: discrepancyRows.filter((d) => d.status === "open").length,
  };
}

export async function listSuppliers(
  organizationId: string,
  filters?: { search?: string; status?: string; category?: string }
) {
  const db = getDb();
  const conditions = [eq(suppliers.organizationId, organizationId)];
  if (filters?.status && filters.status !== "all") {
    conditions.push(eq(suppliers.status, filters.status as SupplierStatus));
  }
  if (filters?.category && filters.category !== "all") {
    conditions.push(
      eq(suppliers.supplierCategory, filters.category as typeof suppliers.supplierCategory._.data)
    );
  }
  if (filters?.search?.trim()) {
    const q = `%${filters.search.trim()}%`;
    conditions.push(
      or(
        ilike(suppliers.legalName, q),
        ilike(suppliers.tradeName, q),
        ilike(suppliers.supplierCode, q),
        ilike(suppliers.gstin, q)
      )!
    );
  }

  return db
    .select()
    .from(suppliers)
    .where(and(...conditions))
    .orderBy(desc(suppliers.createdAt))
    .limit(200);
}

export async function getSupplierDetail(organizationId: string, supplierId: string) {
  const db = getDb();
  const [supplier] = await db
    .select()
    .from(suppliers)
    .where(and(eq(suppliers.organizationId, organizationId), eq(suppliers.id, supplierId)))
    .limit(1);

  if (!supplier) {
    throw new NotFoundError("Supplier not found.");
  }

  const [contacts, addresses, materials, orders, invoices, discrepancies] = await Promise.all([
    db
      .select()
      .from(supplierContacts)
      .where(eq(supplierContacts.supplierId, supplierId))
      .orderBy(desc(supplierContacts.isPrimary), asc(supplierContacts.fullName)),
    db
      .select()
      .from(supplierAddresses)
      .where(eq(supplierAddresses.supplierId, supplierId))
      .orderBy(desc(supplierAddresses.isDefault)),
    db
      .select({
        id: supplierMaterials.id,
        productId: supplierMaterials.productId,
        productName: products.name,
        productCode: products.productCode,
        supplierSku: supplierMaterials.supplierSku,
        purchaseUnitId: supplierMaterials.purchaseUnitId,
        unitCode: measurementUnits.code,
        conversionToBase: supplierMaterials.conversionToBase,
        minOrderQuantity: supplierMaterials.minOrderQuantity,
        leadTimeDays: supplierMaterials.leadTimeDays,
        lastQuotedPrice: supplierMaterials.lastQuotedPrice,
        isPreferred: supplierMaterials.isPreferred,
      })
      .from(supplierMaterials)
      .innerJoin(products, eq(supplierMaterials.productId, products.id))
      .innerJoin(measurementUnits, eq(supplierMaterials.purchaseUnitId, measurementUnits.id))
      .where(eq(supplierMaterials.supplierId, supplierId)),
    db
      .select()
      .from(purchaseOrders)
      .where(eq(purchaseOrders.supplierId, supplierId))
      .orderBy(desc(purchaseOrders.createdAt))
      .limit(25),
    db
      .select()
      .from(supplierInvoices)
      .where(eq(supplierInvoices.supplierId, supplierId))
      .orderBy(desc(supplierInvoices.createdAt))
      .limit(25),
    db
      .select()
      .from(procurementDiscrepancies)
      .where(eq(procurementDiscrepancies.supplierId, supplierId))
      .orderBy(desc(procurementDiscrepancies.createdAt))
      .limit(25),
  ]);

  return { supplier, contacts, addresses, materials, orders, invoices, discrepancies };
}

export async function createSupplier(ctx: FactoryContext, input: unknown) {
  const parsed = createSupplierSchema.parse(input);
  const normalizedGstin = parsed.gstin?.trim().toUpperCase() || null;

  if (normalizedGstin) {
    const check = validateGstin(normalizedGstin);
    if (!check.valid) {
      throw new ValidationError(check.error ?? "Invalid GSTIN.");
    }
  }

  const db = getDb();
  const created = await db.transaction(async (tx) => {
    if (normalizedGstin) {
      const existingGstin = await tx
        .select({ id: suppliers.id })
        .from(suppliers)
        .where(
          and(
            eq(suppliers.organizationId, ctx.organizationId),
            eq(suppliers.gstin, normalizedGstin)
          )
        )
        .limit(1);
      if (existingGstin.length > 0) {
        throw new ConflictError("A supplier with this GSTIN already exists.");
      }
    }

    const existingName = await tx
      .select({ id: suppliers.id })
      .from(suppliers)
      .where(
        and(
          eq(suppliers.organizationId, ctx.organizationId),
          ilike(suppliers.legalName, parsed.legalName)
        )
      )
      .limit(1);
    if (existingName.length > 0) {
      throw new ConflictError("A supplier with this legal name already exists.");
    }

    const { seq, supplierPrefix } = await reserveFactorySequence(
      tx,
      ctx.organizationId,
      "next_supplier_seq"
    );
    const supplierCode = buildSequenceCode(supplierPrefix, seq);

    const [sup] = await tx
      .insert(suppliers)
      .values({
        organizationId: ctx.organizationId,
        supplierCode,
        legalName: parsed.legalName,
        tradeName: parsed.tradeName || null,
        supplierCategory: parsed.supplierCategory,
        status: "pending_approval",
        gstType: parsed.gstType,
        gstin: normalizedGstin,
        pan: parsed.pan?.toUpperCase() || null,
        msmeNumber: parsed.msmeNumber || null,
        paymentTerm: parsed.paymentTerm,
        currency: parsed.currency,
        creditLimit: parsed.creditLimit ?? null,
        defaultLeadTimeDays: parsed.defaultLeadTimeDays,
        primaryEmail: parsed.primaryEmail || null,
        primaryPhone: parsed.primaryPhone || null,
        websiteUrl: parsed.websiteUrl || null,
        bankAccountName: parsed.bankAccountName || null,
        bankName: parsed.bankName || null,
        bankAccountLast4: parsed.bankAccountLast4 || null,
        bankIfsc: parsed.bankIfsc?.toUpperCase() || null,
        notes: parsed.notes || null,
        createdBy: ctx.user.userId,
      })
      .returning();

    if (parsed.primaryContact) {
      await tx.insert(supplierContacts).values({
        organizationId: ctx.organizationId,
        supplierId: sup.id,
        fullName: parsed.primaryContact.fullName,
        designation: parsed.primaryContact.designation || null,
        email: parsed.primaryContact.email || null,
        phone: parsed.primaryContact.phone || null,
        isPrimary: true,
      });
    }

    if (parsed.registeredAddress) {
      await tx.insert(supplierAddresses).values({
        organizationId: ctx.organizationId,
        supplierId: sup.id,
        addressType: parsed.registeredAddress.addressType,
        label: parsed.registeredAddress.label || "Registered Office",
        line1: parsed.registeredAddress.line1,
        line2: parsed.registeredAddress.line2 || null,
        city: parsed.registeredAddress.city,
        state: parsed.registeredAddress.state,
        postalCode: parsed.registeredAddress.postalCode,
        country: parsed.registeredAddress.country,
        isDefault: true,
      });
    }

    return sup;
  });

  await recordSecurityEvent({
    eventType: "factory.purchase.supplier.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { supplierId: created.id, supplierCode: created.supplierCode },
  });
  revalidatePurchasePaths();
  return created;
}

export async function updateSupplier(ctx: FactoryContext, input: unknown) {
  const parsed = updateSupplierSchema.parse(input);
  const normalizedGstin =
    parsed.gstin === undefined ? undefined : parsed.gstin?.trim().toUpperCase() || null;

  if (normalizedGstin) {
    const check = validateGstin(normalizedGstin);
    if (!check.valid) {
      throw new ValidationError(check.error ?? "Invalid GSTIN.");
    }
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(suppliers)
    .where(
      and(eq(suppliers.organizationId, ctx.organizationId), eq(suppliers.id, parsed.supplierId))
    )
    .limit(1);

  if (!existing) {
    throw new NotFoundError("Supplier not found.");
  }

  const isApproving =
    (parsed.status === "approved" || parsed.status === "active") &&
    existing.status === "pending_approval";

  const [updated] = await db
    .update(suppliers)
    .set({
      ...(parsed.legalName !== undefined ? { legalName: parsed.legalName } : {}),
      ...(parsed.tradeName !== undefined ? { tradeName: parsed.tradeName } : {}),
      ...(parsed.supplierCategory !== undefined
        ? { supplierCategory: parsed.supplierCategory }
        : {}),
      ...(parsed.status !== undefined ? { status: parsed.status } : {}),
      ...(parsed.gstType !== undefined ? { gstType: parsed.gstType } : {}),
      ...(normalizedGstin !== undefined ? { gstin: normalizedGstin } : {}),
      ...(parsed.pan !== undefined ? { pan: parsed.pan?.toUpperCase() || null } : {}),
      ...(parsed.msmeNumber !== undefined ? { msmeNumber: parsed.msmeNumber } : {}),
      ...(parsed.paymentTerm !== undefined ? { paymentTerm: parsed.paymentTerm } : {}),
      ...(parsed.creditLimit !== undefined ? { creditLimit: parsed.creditLimit } : {}),
      ...(parsed.defaultLeadTimeDays !== undefined
        ? { defaultLeadTimeDays: parsed.defaultLeadTimeDays }
        : {}),
      ...(parsed.primaryEmail !== undefined ? { primaryEmail: parsed.primaryEmail || null } : {}),
      ...(parsed.primaryPhone !== undefined ? { primaryPhone: parsed.primaryPhone } : {}),
      ...(parsed.notes !== undefined ? { notes: parsed.notes } : {}),
      ...(isApproving ? { approvedBy: ctx.user.userId, approvedAt: new Date() } : {}),
      updatedAt: new Date(),
    })
    .where(
      and(eq(suppliers.organizationId, ctx.organizationId), eq(suppliers.id, parsed.supplierId))
    )
    .returning();

  await recordSecurityEvent({
    eventType: "factory.purchase.supplier.updated",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { supplierId: updated.id, status: updated.status },
  });
  revalidatePurchasePaths();
  return updated;
}

export async function linkSupplierMaterial(ctx: FactoryContext, input: unknown) {
  const parsed = supplierMaterialLinkSchema.parse(input);
  const db = getDb();

  const [created] = await db
    .insert(supplierMaterials)
    .values({
      organizationId: ctx.organizationId,
      supplierId: parsed.supplierId,
      productId: parsed.productId,
      variantId: parsed.variantId || null,
      supplierSku: parsed.supplierSku || null,
      supplierProductName: parsed.supplierProductName || null,
      purchaseUnitId: parsed.purchaseUnitId,
      conversionToBase: parsed.conversionToBase,
      minOrderQuantity: parsed.minOrderQuantity,
      leadTimeDays: parsed.leadTimeDays,
      lastQuotedPrice: parsed.lastQuotedPrice ?? null,
      isPreferred: parsed.isPreferred,
      notes: parsed.notes || null,
    })
    .returning();

  await recordSecurityEvent({
    eventType: "factory.purchase.material_linked",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { supplierId: parsed.supplierId, productId: parsed.productId },
  });
  revalidatePurchasePaths();
  return created;
}

export async function listProcurementMaterials(organizationId: string) {
  const db = getDb();
  const [purchasableProducts, links, units, taxes] = await Promise.all([
    db
      .select({
        id: products.id,
        productCode: products.productCode,
        name: products.name,
        productType: products.productType,
        baseUnitId: products.baseUnitId,
        baseUnitCode: measurementUnits.code,
        taxId: products.taxId,
        taxRatePercent: taxMasters.ratePercent,
        reorderLevel: products.reorderLevel,
        status: products.status,
      })
      .from(products)
      .innerJoin(measurementUnits, eq(products.baseUnitId, measurementUnits.id))
      .leftJoin(taxMasters, eq(products.taxId, taxMasters.id))
      .where(and(eq(products.organizationId, organizationId), eq(products.purchasable, true)))
      .orderBy(asc(products.name)),
    db
      .select({
        id: supplierMaterials.id,
        supplierId: supplierMaterials.supplierId,
        supplierName: suppliers.legalName,
        supplierCode: suppliers.supplierCode,
        productId: supplierMaterials.productId,
        purchaseUnitId: supplierMaterials.purchaseUnitId,
        purchaseUnitCode: measurementUnits.code,
        conversionToBase: supplierMaterials.conversionToBase,
        minOrderQuantity: supplierMaterials.minOrderQuantity,
        leadTimeDays: supplierMaterials.leadTimeDays,
        lastQuotedPrice: supplierMaterials.lastQuotedPrice,
        isPreferred: supplierMaterials.isPreferred,
      })
      .from(supplierMaterials)
      .innerJoin(suppliers, eq(supplierMaterials.supplierId, suppliers.id))
      .innerJoin(measurementUnits, eq(supplierMaterials.purchaseUnitId, measurementUnits.id))
      .where(eq(supplierMaterials.organizationId, organizationId)),
    db
      .select()
      .from(measurementUnits)
      .where(eq(measurementUnits.organizationId, organizationId))
      .orderBy(asc(measurementUnits.code)),
    db
      .select()
      .from(taxMasters)
      .where(eq(taxMasters.organizationId, organizationId))
      .orderBy(asc(taxMasters.code)),
  ]);

  return { purchasableProducts, links, units, taxes };
}

export async function listRequisitions(organizationId: string) {
  const db = getDb();
  return db
    .select()
    .from(purchaseRequisitions)
    .where(eq(purchaseRequisitions.organizationId, organizationId))
    .orderBy(desc(purchaseRequisitions.createdAt))
    .limit(100);
}

export async function getRequisitionDetail(organizationId: string, requisitionId: string) {
  const db = getDb();
  const [req] = await db
    .select()
    .from(purchaseRequisitions)
    .where(
      and(
        eq(purchaseRequisitions.organizationId, organizationId),
        eq(purchaseRequisitions.id, requisitionId)
      )
    )
    .limit(1);
  if (!req) {
    throw new NotFoundError("Purchase requisition not found.");
  }

  const lines = await db
    .select({
      id: purchaseRequisitionLines.id,
      productId: purchaseRequisitionLines.productId,
      productCode: products.productCode,
      productName: products.name,
      unitId: purchaseRequisitionLines.unitId,
      unitCode: measurementUnits.code,
      requestedQuantity: purchaseRequisitionLines.requestedQuantity,
      convertedPoQuantity: purchaseRequisitionLines.convertedPoQuantity,
      estimatedUnitCost: purchaseRequisitionLines.estimatedUnitCost,
      preferredSupplierId: purchaseRequisitionLines.preferredSupplierId,
      specificationNotes: purchaseRequisitionLines.specificationNotes,
    })
    .from(purchaseRequisitionLines)
    .innerJoin(products, eq(purchaseRequisitionLines.productId, products.id))
    .innerJoin(measurementUnits, eq(purchaseRequisitionLines.unitId, measurementUnits.id))
    .where(eq(purchaseRequisitionLines.requisitionId, requisitionId));

  return { requisition: req, lines };
}

export async function createRequisition(ctx: FactoryContext, input: unknown) {
  const parsed = createRequisitionSchema.parse(input);
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const { seq } = await reserveFactorySequence(tx, ctx.organizationId, "next_requisition_seq");
    const requisitionNumber = buildSequenceCode("PR", seq);

    const [req] = await tx
      .insert(purchaseRequisitions)
      .values({
        organizationId: ctx.organizationId,
        requisitionNumber,
        departmentId: parsed.departmentId || null,
        requestedByUserId: ctx.user.userId,
        priority: parsed.priority,
        requiredByDate: parsed.requiredByDate,
        purpose: parsed.purpose,
        status: parsed.submitImmediately ? "pending_approval" : "draft",
        notes: parsed.notes || null,
      })
      .returning();

    await tx.insert(purchaseRequisitionLines).values(
      parsed.lines.map((line) => ({
        organizationId: ctx.organizationId,
        requisitionId: req.id,
        productId: line.productId,
        variantId: line.variantId || null,
        unitId: line.unitId,
        requestedQuantity: line.requestedQuantity,
        estimatedUnitCost: line.estimatedUnitCost ?? null,
        preferredSupplierId: line.preferredSupplierId || null,
        specificationNotes: line.specificationNotes || null,
      }))
    );

    return req;
  });

  await recordSecurityEvent({
    eventType: "factory.purchase.requisition.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { requisitionId: created.id, requisitionNumber: created.requisitionNumber },
  });
  revalidatePurchasePaths();
  return created;
}

export async function updateRequisitionStatus(ctx: FactoryContext, input: unknown) {
  const parsed = updateRequisitionStatusSchema.parse(input);
  const db = getDb();

  const [existing] = await db
    .select()
    .from(purchaseRequisitions)
    .where(
      and(
        eq(purchaseRequisitions.organizationId, ctx.organizationId),
        eq(purchaseRequisitions.id, parsed.requisitionId)
      )
    )
    .limit(1);
  if (!existing) {
    throw new NotFoundError("Purchase requisition not found.");
  }

  const [updated] = await db
    .update(purchaseRequisitions)
    .set({
      status: parsed.status as RequisitionStatus,
      ...(parsed.status === "approved"
        ? { approvedBy: ctx.user.userId, approvedAt: new Date() }
        : {}),
      ...(parsed.rejectionReason !== undefined ? { rejectionReason: parsed.rejectionReason } : {}),
      updatedAt: new Date(),
    })
    .where(eq(purchaseRequisitions.id, existing.id))
    .returning();

  await recordSecurityEvent({
    eventType: "factory.purchase.requisition.status_changed",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { requisitionId: updated.id, status: updated.status },
  });
  revalidatePurchasePaths();
  return updated;
}

export async function listRfqs(organizationId: string) {
  const db = getDb();
  return db
    .select()
    .from(purchaseRfqs)
    .where(eq(purchaseRfqs.organizationId, organizationId))
    .orderBy(desc(purchaseRfqs.createdAt))
    .limit(100);
}

export async function createRfq(ctx: FactoryContext, input: unknown) {
  const parsed = createRfqSchema.parse(input);
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const { seq } = await reserveFactorySequence(tx, ctx.organizationId, "next_rfq_seq");
    const rfqNumber = buildSequenceCode("RFQ", seq);

    const [rfq] = await tx
      .insert(purchaseRfqs)
      .values({
        organizationId: ctx.organizationId,
        rfqNumber,
        title: parsed.title,
        requisitionId: parsed.requisitionId || null,
        issueDate: parsed.issueDate,
        responseDeadline: parsed.responseDeadline,
        status: parsed.status,
        termsAndConditions: parsed.termsAndConditions || null,
        createdBy: ctx.user.userId,
      })
      .returning();

    const uniqueSuppliers = [...new Set(parsed.supplierIds)];
    await tx.insert(purchaseRfqSuppliers).values(
      uniqueSuppliers.map((supplierId) => ({
        organizationId: ctx.organizationId,
        rfqId: rfq.id,
        supplierId,
      }))
    );

    return rfq;
  });

  await recordSecurityEvent({
    eventType: "factory.purchase.rfq.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { rfqId: created.id, rfqNumber: created.rfqNumber },
  });
  revalidatePurchasePaths();
  return created;
}

export async function listQuotations(organizationId: string) {
  const db = getDb();
  return db
    .select({
      id: supplierQuotations.id,
      rfqId: supplierQuotations.rfqId,
      supplierId: supplierQuotations.supplierId,
      supplierName: suppliers.legalName,
      supplierCode: suppliers.supplierCode,
      quotationReference: supplierQuotations.quotationReference,
      quotationDate: supplierQuotations.quotationDate,
      validUntil: supplierQuotations.validUntil,
      paymentTerm: supplierQuotations.paymentTerm,
      freightCharges: supplierQuotations.freightCharges,
      subtotalAmount: supplierQuotations.subtotalAmount,
      taxAmount: supplierQuotations.taxAmount,
      totalAmount: supplierQuotations.totalAmount,
      deliveryLeadTimeDays: supplierQuotations.deliveryLeadTimeDays,
      status: supplierQuotations.status,
      selectionJustification: supplierQuotations.selectionJustification,
    })
    .from(supplierQuotations)
    .innerJoin(suppliers, eq(supplierQuotations.supplierId, suppliers.id))
    .where(eq(supplierQuotations.organizationId, organizationId))
    .orderBy(desc(supplierQuotations.createdAt))
    .limit(100);
}

export async function createQuotation(ctx: FactoryContext, input: unknown) {
  const parsed = createQuotationSchema.parse(input);
  const db = getDb();

  const computedLines = parsed.lines.map((line) => {
    const lineTotals = computePoLineAmounts({
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      discountPercent: line.discountPercent,
      taxRatePercent: line.taxRatePercent,
    });
    const normalizedBaseUnitCost = computeNormalizedBaseUnitCost({
      unitPrice: line.unitPrice,
      discountPercent: line.discountPercent,
      conversionToBase: line.conversionToBase,
    });
    return { line, lineTotals, normalizedBaseUnitCost };
  });

  const totals = computePoTotals(
    computedLines.map((c) => c.lineTotals),
    parsed.freightCharges,
    "0"
  );

  const created = await db.transaction(async (tx) => {
    const [quotation] = await tx
      .insert(supplierQuotations)
      .values({
        organizationId: ctx.organizationId,
        rfqId: parsed.rfqId || null,
        supplierId: parsed.supplierId,
        quotationReference: parsed.quotationReference,
        quotationDate: parsed.quotationDate,
        validUntil: parsed.validUntil,
        paymentTerm: parsed.paymentTerm,
        freightCharges: parsed.freightCharges,
        subtotalAmount: totals.subtotalAmount,
        taxAmount: totals.taxTotal,
        totalAmount: totals.grandTotal,
        deliveryLeadTimeDays: parsed.deliveryLeadTimeDays,
        status: "received",
        notes: parsed.notes || null,
        createdBy: ctx.user.userId,
      })
      .returning();

    await tx.insert(supplierQuotationLines).values(
      computedLines.map(({ line, lineTotals, normalizedBaseUnitCost }) => ({
        organizationId: ctx.organizationId,
        quotationId: quotation.id,
        productId: line.productId,
        variantId: line.variantId || null,
        unitId: line.unitId,
        conversionToBase: line.conversionToBase,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        discountPercent: line.discountPercent,
        taxId: line.taxId || null,
        taxRatePercent: line.taxRatePercent,
        normalizedBaseUnitCost,
        lineTotal: lineTotals.lineTotal,
        remarks: line.remarks || null,
      }))
    );

    if (parsed.rfqId) {
      await tx
        .update(purchaseRfqSuppliers)
        .set({ responseStatus: "quoted", respondedAt: new Date() })
        .where(
          and(
            eq(purchaseRfqSuppliers.rfqId, parsed.rfqId),
            eq(purchaseRfqSuppliers.supplierId, parsed.supplierId)
          )
        );
    }

    return quotation;
  });

  await recordSecurityEvent({
    eventType: "factory.purchase.quotation.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { quotationId: created.id, supplierId: parsed.supplierId },
  });
  revalidatePurchasePaths();
  return created;
}

export async function selectQuotation(ctx: FactoryContext, input: unknown) {
  const parsed = selectQuotationSchema.parse(input);
  const db = getDb();

  const [updated] = await db
    .update(supplierQuotations)
    .set({
      status: parsed.status,
      selectionJustification: parsed.selectionJustification,
      selectedBy: ctx.user.userId,
      selectedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(supplierQuotations.organizationId, ctx.organizationId),
        eq(supplierQuotations.id, parsed.quotationId)
      )
    )
    .returning();

  if (!updated) {
    throw new NotFoundError("Supplier quotation not found.");
  }

  await recordSecurityEvent({
    eventType: "factory.purchase.quotation.selected",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { quotationId: updated.id, status: updated.status },
  });
  revalidatePurchasePaths();
  return updated;
}

export async function getQuotationComparison(organizationId: string, rfqId?: string) {
  const db = getDb();
  const qConditions = [eq(supplierQuotations.organizationId, organizationId)];
  if (rfqId) {
    qConditions.push(eq(supplierQuotations.rfqId, rfqId));
  }

  const quotations = await db
    .select({
      id: supplierQuotations.id,
      rfqId: supplierQuotations.rfqId,
      supplierId: supplierQuotations.supplierId,
      supplierName: suppliers.legalName,
      quotationReference: supplierQuotations.quotationReference,
      totalAmount: supplierQuotations.totalAmount,
      freightCharges: supplierQuotations.freightCharges,
      deliveryLeadTimeDays: supplierQuotations.deliveryLeadTimeDays,
      paymentTerm: supplierQuotations.paymentTerm,
      status: supplierQuotations.status,
      selectionJustification: supplierQuotations.selectionJustification,
    })
    .from(supplierQuotations)
    .innerJoin(suppliers, eq(supplierQuotations.supplierId, suppliers.id))
    .where(and(...qConditions))
    .orderBy(asc(supplierQuotations.totalAmount));

  if (quotations.length === 0) {
    return { quotations: [], lines: [] };
  }

  const qIds = quotations.map((q) => q.id);
  const lines = await db
    .select({
      id: supplierQuotationLines.id,
      quotationId: supplierQuotationLines.quotationId,
      productId: supplierQuotationLines.productId,
      productName: products.name,
      productCode: products.productCode,
      unitCode: measurementUnits.code,
      quantity: supplierQuotationLines.quantity,
      unitPrice: supplierQuotationLines.unitPrice,
      normalizedBaseUnitCost: supplierQuotationLines.normalizedBaseUnitCost,
      lineTotal: supplierQuotationLines.lineTotal,
    })
    .from(supplierQuotationLines)
    .innerJoin(products, eq(supplierQuotationLines.productId, products.id))
    .innerJoin(measurementUnits, eq(supplierQuotationLines.unitId, measurementUnits.id))
    .where(inArray(supplierQuotationLines.quotationId, qIds));

  return { quotations, lines };
}

export async function listPurchaseOrders(organizationId: string) {
  const db = getDb();
  return db
    .select({
      id: purchaseOrders.id,
      poNumber: purchaseOrders.poNumber,
      revisionNumber: purchaseOrders.revisionNumber,
      supplierId: purchaseOrders.supplierId,
      supplierName: suppliers.legalName,
      supplierCode: suppliers.supplierCode,
      orderDate: purchaseOrders.orderDate,
      expectedDeliveryDate: purchaseOrders.expectedDeliveryDate,
      grandTotal: purchaseOrders.grandTotal,
      status: purchaseOrders.status,
      createdAt: purchaseOrders.createdAt,
    })
    .from(purchaseOrders)
    .innerJoin(suppliers, eq(purchaseOrders.supplierId, suppliers.id))
    .where(eq(purchaseOrders.organizationId, organizationId))
    .orderBy(desc(purchaseOrders.createdAt))
    .limit(100);
}

export async function getPurchaseOrderDetail(organizationId: string, poId: string) {
  const db = getDb();
  const [po] = await db
    .select()
    .from(purchaseOrders)
    .where(and(eq(purchaseOrders.organizationId, organizationId), eq(purchaseOrders.id, poId)))
    .limit(1);

  if (!po) {
    throw new NotFoundError("Purchase order not found.");
  }

  const [supplier, lines, receipts, invoices, revisions] = await Promise.all([
    db.select().from(suppliers).where(eq(suppliers.id, po.supplierId)).limit(1),
    db
      .select({
        id: purchaseOrderLines.id,
        productId: purchaseOrderLines.productId,
        productCode: products.productCode,
        productName: products.name,
        variantId: purchaseOrderLines.variantId,
        unitId: purchaseOrderLines.unitId,
        unitCode: measurementUnits.code,
        conversionToBase: purchaseOrderLines.conversionToBase,
        orderedQuantity: purchaseOrderLines.orderedQuantity,
        receivedQuantity: purchaseOrderLines.receivedQuantity,
        rejectedQuantity: purchaseOrderLines.rejectedQuantity,
        returnedQuantity: purchaseOrderLines.returnedQuantity,
        billedQuantity: purchaseOrderLines.billedQuantity,
        unitPrice: purchaseOrderLines.unitPrice,
        discountPercent: purchaseOrderLines.discountPercent,
        taxRatePercent: purchaseOrderLines.taxRatePercent,
        lineSubtotal: purchaseOrderLines.lineSubtotal,
        lineDiscountAmount: purchaseOrderLines.lineDiscountAmount,
        lineTaxAmount: purchaseOrderLines.lineTaxAmount,
        lineTotal: purchaseOrderLines.lineTotal,
      })
      .from(purchaseOrderLines)
      .innerJoin(products, eq(purchaseOrderLines.productId, products.id))
      .innerJoin(measurementUnits, eq(purchaseOrderLines.unitId, measurementUnits.id))
      .where(eq(purchaseOrderLines.purchaseOrderId, poId)),
    db
      .select()
      .from(goodsReceipts)
      .where(eq(goodsReceipts.purchaseOrderId, poId))
      .orderBy(desc(goodsReceipts.createdAt)),
    db
      .select()
      .from(supplierInvoices)
      .where(eq(supplierInvoices.purchaseOrderId, poId))
      .orderBy(desc(supplierInvoices.createdAt)),
    db
      .select()
      .from(purchaseOrderRevisions)
      .where(eq(purchaseOrderRevisions.purchaseOrderId, poId))
      .orderBy(desc(purchaseOrderRevisions.revisionNumber)),
  ]);

  return { po, supplier: supplier[0] ?? null, lines, receipts, invoices, revisions };
}

export async function createPurchaseOrder(ctx: FactoryContext, input: unknown) {
  const parsed = createPurchaseOrderSchema.parse(input);
  const db = getDb();

  const computedLines = parsed.lines.map((line) => ({
    line,
    computed: computePoLineAmounts({
      quantity: line.orderedQuantity,
      unitPrice: line.unitPrice,
      discountPercent: line.discountPercent,
      taxRatePercent: line.taxRatePercent,
    }),
  }));

  const totals = computePoTotals(
    computedLines.map((c) => c.computed),
    parsed.freightCharges,
    parsed.otherCharges
  );

  const created = await db.transaction(async (tx) => {
    const [sup] = await tx
      .select({ id: suppliers.id, status: suppliers.status })
      .from(suppliers)
      .where(
        and(eq(suppliers.organizationId, ctx.organizationId), eq(suppliers.id, parsed.supplierId))
      )
      .limit(1);

    if (!sup) {
      throw new NotFoundError("Supplier not found.");
    }
    if (sup.status === "blacklisted" || sup.status === "archived" || sup.status === "on_hold") {
      throw new ValidationError(
        `Cannot issue a Purchase Order for supplier in '${sup.status}' status.`
      );
    }

    const { seq } = await reserveFactorySequence(tx, ctx.organizationId, "next_po_seq");
    const poNumber = buildPoNumber(seq, new Date(parsed.orderDate));

    const [po] = await tx
      .insert(purchaseOrders)
      .values({
        organizationId: ctx.organizationId,
        poNumber,
        supplierId: parsed.supplierId,
        requisitionId: parsed.requisitionId || null,
        quotationId: parsed.quotationId || null,
        orderDate: parsed.orderDate,
        expectedDeliveryDate: parsed.expectedDeliveryDate,
        paymentTerm: parsed.paymentTerm,
        deliveryAddress: parsed.deliveryAddress || null,
        subtotalAmount: totals.subtotalAmount,
        discountTotal: totals.discountTotal,
        taxTotal: totals.taxTotal,
        freightCharges: parsed.freightCharges,
        otherCharges: parsed.otherCharges,
        grandTotal: totals.grandTotal,
        status: parsed.submitForApproval ? "pending_approval" : "draft",
        termsAndConditions: parsed.termsAndConditions || null,
        notes: parsed.notes || null,
        createdBy: ctx.user.userId,
      })
      .returning();

    await tx.insert(purchaseOrderLines).values(
      computedLines.map(({ line, computed }) => ({
        organizationId: ctx.organizationId,
        purchaseOrderId: po.id,
        requisitionLineId: line.requisitionLineId || null,
        productId: line.productId,
        variantId: line.variantId || null,
        unitId: line.unitId,
        conversionToBase: line.conversionToBase,
        orderedQuantity: line.orderedQuantity,
        unitPrice: line.unitPrice,
        discountPercent: line.discountPercent,
        taxId: line.taxId || null,
        taxRatePercent: line.taxRatePercent,
        lineSubtotal: computed.lineSubtotal,
        lineDiscountAmount: computed.lineDiscountAmount,
        lineTaxAmount: computed.lineTaxAmount,
        lineTotal: computed.lineTotal,
        remarks: line.remarks || null,
      }))
    );

    return po;
  });

  await recordSecurityEvent({
    eventType: "factory.purchase.po.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { purchaseOrderId: created.id, poNumber: created.poNumber },
  });
  revalidatePurchasePaths();
  return created;
}

export async function updatePurchaseOrderStatus(ctx: FactoryContext, input: unknown) {
  const parsed = updatePoStatusSchema.parse(input);
  const db = getDb();

  const [existing] = await db
    .select()
    .from(purchaseOrders)
    .where(
      and(
        eq(purchaseOrders.organizationId, ctx.organizationId),
        eq(purchaseOrders.id, parsed.purchaseOrderId)
      )
    )
    .limit(1);

  if (!existing) {
    throw new NotFoundError("Purchase order not found.");
  }

  const [updated] = await db
    .update(purchaseOrders)
    .set({
      status: parsed.status as PurchaseOrderStatus,
      ...(parsed.status === "approved"
        ? { approvedBy: ctx.user.userId, approvedAt: new Date() }
        : {}),
      ...(parsed.status === "sent" ? { sentAt: new Date() } : {}),
      ...(parsed.status === "cancelled" && parsed.reason
        ? { cancellationReason: parsed.reason }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(purchaseOrders.id, existing.id))
    .returning();

  await recordSecurityEvent({
    eventType: "factory.purchase.po.status_changed",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { purchaseOrderId: updated.id, status: updated.status },
  });
  revalidatePurchasePaths();
  return updated;
}

export async function listGoodsReceipts(organizationId: string) {
  const db = getDb();
  return db
    .select({
      id: goodsReceipts.id,
      grnNumber: goodsReceipts.grnNumber,
      purchaseOrderId: goodsReceipts.purchaseOrderId,
      poNumber: purchaseOrders.poNumber,
      supplierId: goodsReceipts.supplierId,
      supplierName: suppliers.legalName,
      receiptDate: goodsReceipts.receiptDate,
      supplierChallanNumber: goodsReceipts.supplierChallanNumber,
      status: goodsReceipts.status,
      inventoryPostingStatus: goodsReceipts.inventoryPostingStatus,
      createdAt: goodsReceipts.createdAt,
    })
    .from(goodsReceipts)
    .innerJoin(purchaseOrders, eq(goodsReceipts.purchaseOrderId, purchaseOrders.id))
    .innerJoin(suppliers, eq(goodsReceipts.supplierId, suppliers.id))
    .where(eq(goodsReceipts.organizationId, organizationId))
    .orderBy(desc(goodsReceipts.createdAt))
    .limit(100);
}

export async function createGoodsReceipt(ctx: FactoryContext, input: unknown) {
  const parsed = createGrnSchema.parse(input);
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const [po] = await tx
      .select()
      .from(purchaseOrders)
      .where(
        and(
          eq(purchaseOrders.organizationId, ctx.organizationId),
          eq(purchaseOrders.id, parsed.purchaseOrderId)
        )
      )
      .limit(1);

    if (!po) {
      throw new NotFoundError("Purchase order not found.");
    }
    if (!["approved", "sent", "acknowledged", "partially_received"].includes(po.status)) {
      throw new ValidationError(
        `Goods receipt cannot be created when PO is in '${po.status}' status.`
      );
    }

    const poLineIds = parsed.lines.map((l) => l.purchaseOrderLineId);
    const lockedPoLines = await tx.execute<{
      id: string;
      product_id: string;
      variant_id: string | null;
      unit_id: string;
      conversion_to_base: string;
      ordered_quantity: string;
      received_quantity: string;
      rejected_quantity: string;
    }>(sql`
      SELECT id, product_id, variant_id, unit_id, conversion_to_base, ordered_quantity, received_quantity, rejected_quantity
      FROM manufacturing.purchase_order_lines
      WHERE purchase_order_id = ${po.id}
        AND id = ANY(${sql.raw(`ARRAY[${poLineIds.map((id) => `'${id}'::uuid`).join(",")}]`)})
      FOR UPDATE
    `);

    const poLineMap = new Map(lockedPoLines.rows.map((r) => [r.id, r]));

    for (const line of parsed.lines) {
      const poLine = poLineMap.get(line.purchaseOrderLineId);
      if (!poLine) {
        throw new NotFoundError(`PO line ${line.purchaseOrderLineId} not found.`);
      }

      const rec4 = parseScaledDecimal(line.receivedQuantity, 4);
      const acc4 = parseScaledDecimal(line.acceptedQuantity, 4);
      const rej4 = parseScaledDecimal(line.rejectedQuantity, 4);
      if (acc4 + rej4 !== rec4) {
        throw new ValidationError("Accepted + rejected quantity must equal received quantity.");
      }

      const ordered4 = parseScaledDecimal(poLine.ordered_quantity, 4);
      const alreadyAccepted4 = parseScaledDecimal(poLine.received_quantity, 4);
      if (alreadyAccepted4 + acc4 > ordered4) {
        throw new ConflictError(
          `Over-receipt blocked: accepted quantity (${line.acceptedQuantity}) exceeds remaining open PO quantity.`
        );
      }
    }

    const { seq } = await reserveFactorySequence(tx, ctx.organizationId, "next_grn_seq");
    const grnNumber = buildSequenceCode("GRN", seq);

    const anyRejected = parsed.lines.some(
      (l) => parseScaledDecimal(l.rejectedQuantity, 4) > BigInt(0)
    );
    const anyAccepted = parsed.lines.some(
      (l) => parseScaledDecimal(l.acceptedQuantity, 4) > BigInt(0)
    );
    const grnStatus =
      anyAccepted && anyRejected ? "partially_accepted" : anyRejected ? "rejected" : "accepted";

    const [grn] = await tx
      .insert(goodsReceipts)
      .values({
        organizationId: ctx.organizationId,
        grnNumber,
        purchaseOrderId: po.id,
        supplierId: po.supplierId,
        receiptDate: parsed.receiptDate,
        supplierChallanNumber: parsed.supplierChallanNumber || null,
        vehicleNumber: parsed.vehicleNumber || null,
        transporterName: parsed.transporterName || null,
        receivedByUserId: ctx.user.userId,
        status: grnStatus,
        inventoryPostingStatus: "pending_phase_11_inventory",
        notes: parsed.notes || null,
      })
      .returning();

    for (const line of parsed.lines) {
      const poLine = poLineMap.get(line.purchaseOrderLineId)!;
      await tx.insert(goodsReceiptLines).values({
        organizationId: ctx.organizationId,
        goodsReceiptId: grn.id,
        purchaseOrderLineId: poLine.id,
        productId: poLine.product_id,
        variantId: poLine.variant_id,
        unitId: poLine.unit_id,
        conversionToBase: poLine.conversion_to_base,
        receivedQuantity: line.receivedQuantity,
        acceptedQuantity: line.acceptedQuantity,
        rejectedQuantity: line.rejectedQuantity,
        batchNumber: line.batchNumber || null,
        rejectionReason: line.rejectionReason || null,
      });

      const newReceived = formatScaledDecimal(
        parseScaledDecimal(poLine.received_quantity, 4) +
          parseScaledDecimal(line.acceptedQuantity, 4),
        4
      );
      const newRejected = formatScaledDecimal(
        parseScaledDecimal(poLine.rejected_quantity, 4) +
          parseScaledDecimal(line.rejectedQuantity, 4),
        4
      );

      await tx
        .update(purchaseOrderLines)
        .set({
          receivedQuantity: newReceived,
          rejectedQuantity: newRejected,
        })
        .where(eq(purchaseOrderLines.id, poLine.id));
    }

    const allPoLines = await tx
      .select({
        orderedQuantity: purchaseOrderLines.orderedQuantity,
        receivedQuantity: purchaseOrderLines.receivedQuantity,
      })
      .from(purchaseOrderLines)
      .where(eq(purchaseOrderLines.purchaseOrderId, po.id));

    const allFulfilled = allPoLines.every(
      (l) => parseScaledDecimal(l.receivedQuantity, 4) >= parseScaledDecimal(l.orderedQuantity, 4)
    );
    const anyFulfilled = allPoLines.some(
      (l) => parseScaledDecimal(l.receivedQuantity, 4) > BigInt(0)
    );

    if (anyFulfilled) {
      await tx
        .update(purchaseOrders)
        .set({
          status: allFulfilled ? "fully_received" : "partially_received",
          updatedAt: new Date(),
        })
        .where(eq(purchaseOrders.id, po.id));
    }

    return grn;
  });

  await recordSecurityEvent({
    eventType: "factory.purchase.grn.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { grnId: created.id, grnNumber: created.grnNumber },
  });
  revalidatePurchasePaths();
  return created;
}

export async function listPurchaseReturns(organizationId: string) {
  const db = getDb();
  return db
    .select({
      id: purchaseReturns.id,
      returnNumber: purchaseReturns.returnNumber,
      supplierId: purchaseReturns.supplierId,
      supplierName: suppliers.legalName,
      purchaseOrderId: purchaseReturns.purchaseOrderId,
      poNumber: purchaseOrders.poNumber,
      goodsReceiptId: purchaseReturns.goodsReceiptId,
      grnNumber: goodsReceipts.grnNumber,
      returnDate: purchaseReturns.returnDate,
      reason: purchaseReturns.reason,
      status: purchaseReturns.status,
      totalReturnAmount: purchaseReturns.totalReturnAmount,
    })
    .from(purchaseReturns)
    .innerJoin(suppliers, eq(purchaseReturns.supplierId, suppliers.id))
    .innerJoin(purchaseOrders, eq(purchaseReturns.purchaseOrderId, purchaseOrders.id))
    .innerJoin(goodsReceipts, eq(purchaseReturns.goodsReceiptId, goodsReceipts.id))
    .where(eq(purchaseReturns.organizationId, organizationId))
    .orderBy(desc(purchaseReturns.createdAt))
    .limit(100);
}

export async function createPurchaseReturn(ctx: FactoryContext, input: unknown) {
  const parsed = createPurchaseReturnSchema.parse(input);
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const [grn] = await tx
      .select()
      .from(goodsReceipts)
      .where(
        and(
          eq(goodsReceipts.organizationId, ctx.organizationId),
          eq(goodsReceipts.id, parsed.goodsReceiptId)
        )
      )
      .limit(1);

    if (!grn) {
      throw new NotFoundError("Goods receipt note not found.");
    }

    const grnLines = await tx
      .select({
        id: goodsReceiptLines.id,
        purchaseOrderLineId: goodsReceiptLines.purchaseOrderLineId,
        productId: goodsReceiptLines.productId,
        receivedQuantity: goodsReceiptLines.receivedQuantity,
        returnedQuantity: goodsReceiptLines.returnedQuantity,
        poUnitPrice: purchaseOrderLines.unitPrice,
        poReturnedQuantity: purchaseOrderLines.returnedQuantity,
      })
      .from(goodsReceiptLines)
      .innerJoin(
        purchaseOrderLines,
        eq(goodsReceiptLines.purchaseOrderLineId, purchaseOrderLines.id)
      )
      .where(eq(goodsReceiptLines.goodsReceiptId, grn.id));

    const grnLineMap = new Map(grnLines.map((l) => [l.id, l]));
    let totalReturnPaise = BigInt(0);
    const preparedLines: Array<{
      grnLineId: string;
      poLineId: string;
      productId: string;
      returnQty: string;
      unitPrice: string;
      lineTotal: string;
      reason: string | null;
      newGrnReturned: string;
      newPoReturned: string;
    }> = [];

    for (const line of parsed.lines) {
      const grnLine = grnLineMap.get(line.goodsReceiptLineId);
      if (!grnLine) {
        throw new NotFoundError(`GRN line ${line.goodsReceiptLineId} not found.`);
      }
      const ret4 = parseScaledDecimal(line.returnQuantity, 4);
      const maxEligible4 =
        parseScaledDecimal(grnLine.receivedQuantity, 4) -
        parseScaledDecimal(grnLine.returnedQuantity, 4);

      if (ret4 > maxEligible4) {
        throw new ConflictError(
          `Return quantity (${line.returnQuantity}) exceeds eligible receipt quantity.`
        );
      }

      const computed = computePoLineAmounts({
        quantity: line.returnQuantity,
        unitPrice: grnLine.poUnitPrice,
      });
      totalReturnPaise += parseScaledDecimal(computed.lineTotal, 2);

      preparedLines.push({
        grnLineId: grnLine.id,
        poLineId: grnLine.purchaseOrderLineId,
        productId: grnLine.productId,
        returnQty: line.returnQuantity,
        unitPrice: grnLine.poUnitPrice,
        lineTotal: computed.lineTotal,
        reason: line.reason || null,
        newGrnReturned: formatScaledDecimal(
          parseScaledDecimal(grnLine.returnedQuantity, 4) + ret4,
          4
        ),
        newPoReturned: formatScaledDecimal(
          parseScaledDecimal(grnLine.poReturnedQuantity, 4) + ret4,
          4
        ),
      });
    }

    const { seq } = await reserveFactorySequence(tx, ctx.organizationId, "next_return_seq");
    const returnNumber = buildSequenceCode("PRET", seq);

    const [ret] = await tx
      .insert(purchaseReturns)
      .values({
        organizationId: ctx.organizationId,
        returnNumber,
        supplierId: grn.supplierId,
        purchaseOrderId: grn.purchaseOrderId,
        goodsReceiptId: grn.id,
        returnDate: parsed.returnDate,
        reason: parsed.reason,
        status: parsed.status,
        totalReturnAmount: formatScaledDecimal(totalReturnPaise, 2),
        createdBy: ctx.user.userId,
        ...(parsed.status === "approved"
          ? { approvedBy: ctx.user.userId, approvedAt: new Date() }
          : {}),
      })
      .returning();

    for (const item of preparedLines) {
      await tx.insert(purchaseReturnLines).values({
        organizationId: ctx.organizationId,
        purchaseReturnId: ret.id,
        goodsReceiptLineId: item.grnLineId,
        productId: item.productId,
        returnQuantity: item.returnQty,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
        reason: item.reason,
      });

      await tx
        .update(goodsReceiptLines)
        .set({ returnedQuantity: item.newGrnReturned })
        .where(eq(goodsReceiptLines.id, item.grnLineId));

      await tx
        .update(purchaseOrderLines)
        .set({ returnedQuantity: item.newPoReturned })
        .where(eq(purchaseOrderLines.id, item.poLineId));
    }

    return ret;
  });

  await recordSecurityEvent({
    eventType: "factory.purchase.return.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { purchaseReturnId: created.id, returnNumber: created.returnNumber },
  });
  revalidatePurchasePaths();
  return created;
}

export async function listSupplierInvoices(organizationId: string) {
  const db = getDb();
  return db
    .select({
      id: supplierInvoices.id,
      supplierId: supplierInvoices.supplierId,
      supplierName: suppliers.legalName,
      purchaseOrderId: supplierInvoices.purchaseOrderId,
      poNumber: purchaseOrders.poNumber,
      supplierInvoiceNumber: supplierInvoices.supplierInvoiceNumber,
      invoiceDate: supplierInvoices.invoiceDate,
      dueDate: supplierInvoices.dueDate,
      totalAmount: supplierInvoices.totalAmount,
      matchStatus: supplierInvoices.matchStatus,
      status: supplierInvoices.status,
      apPostingStatus: supplierInvoices.apPostingStatus,
      discrepancySummary: supplierInvoices.discrepancySummary,
    })
    .from(supplierInvoices)
    .innerJoin(suppliers, eq(supplierInvoices.supplierId, suppliers.id))
    .innerJoin(purchaseOrders, eq(supplierInvoices.purchaseOrderId, purchaseOrders.id))
    .where(eq(supplierInvoices.organizationId, organizationId))
    .orderBy(desc(supplierInvoices.createdAt))
    .limit(100);
}

export async function createSupplierInvoice(ctx: FactoryContext, input: unknown) {
  const parsed = createSupplierInvoiceSchema.parse(input);
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const [po] = await tx
      .select()
      .from(purchaseOrders)
      .where(
        and(
          eq(purchaseOrders.organizationId, ctx.organizationId),
          eq(purchaseOrders.id, parsed.purchaseOrderId)
        )
      )
      .limit(1);

    if (!po) {
      throw new NotFoundError("Purchase order not found.");
    }

    const dup = await tx
      .select({ id: supplierInvoices.id })
      .from(supplierInvoices)
      .where(
        and(
          eq(supplierInvoices.organizationId, ctx.organizationId),
          eq(supplierInvoices.supplierId, po.supplierId),
          eq(supplierInvoices.supplierInvoiceNumber, parsed.supplierInvoiceNumber)
        )
      )
      .limit(1);
    if (dup.length > 0) {
      throw new ConflictError("This supplier invoice number is already registered.");
    }

    const poLines = await tx
      .select()
      .from(purchaseOrderLines)
      .where(eq(purchaseOrderLines.purchaseOrderId, po.id));
    const poLineMap = new Map(poLines.map((l) => [l.id, l]));

    let subtotalPaise = BigInt(0);
    let taxPaise = BigInt(0);
    let overallMatchStatus:
      "matched" | "quantity_mismatch" | "price_mismatch" | "tax_mismatch" | "over_billed" =
      "matched";
    const allReasons: string[] = [];

    const preparedLines = parsed.lines.map((line) => {
      const poLine = poLineMap.get(line.purchaseOrderLineId);
      if (!poLine) {
        throw new NotFoundError(`PO line ${line.purchaseOrderLineId} not found.`);
      }

      const computed = computePoLineAmounts({
        quantity: line.billedQuantity,
        unitPrice: line.billedUnitPrice,
      });
      const lineSub = parseScaledDecimal(computed.lineSubtotal, 2);
      const lineTax = parseScaledDecimal(line.taxAmount, 2);
      const lineTotal = lineSub + lineTax;
      subtotalPaise += lineSub;
      taxPaise += lineTax;

      const match = evaluateThreeWayMatch({
        orderedQty: poLine.orderedQuantity,
        receivedAcceptedQty: poLine.receivedQuantity,
        returnedQty: poLine.returnedQuantity,
        alreadyBilledQty: poLine.billedQuantity,
        invoiceBilledQty: line.billedQuantity,
        poUnitPrice: poLine.unitPrice,
        invoiceUnitPrice: line.billedUnitPrice,
        poLineTaxAmount: poLine.lineTaxAmount,
        invoiceLineTaxAmount: line.taxAmount,
      });

      if (match.matchStatus !== "matched") {
        overallMatchStatus = match.matchStatus;
        allReasons.push(...match.reasons);
      }

      return {
        poLine,
        billedQuantity: line.billedQuantity,
        billedUnitPrice: line.billedUnitPrice,
        taxAmount: line.taxAmount,
        lineTotal: formatScaledDecimal(lineTotal, 2),
        newBilledQty: formatScaledDecimal(
          parseScaledDecimal(poLine.billedQuantity, 4) + parseScaledDecimal(line.billedQuantity, 4),
          4
        ),
      };
    });

    const otherPaise = parseScaledDecimal(parsed.otherCharges, 2);
    const totalPaise = subtotalPaise + taxPaise + otherPaise;
    const invoiceStatus = overallMatchStatus === "matched" ? "matched" : "discrepancy_hold";

    const [invoice] = await tx
      .insert(supplierInvoices)
      .values({
        organizationId: ctx.organizationId,
        supplierId: po.supplierId,
        purchaseOrderId: po.id,
        supplierInvoiceNumber: parsed.supplierInvoiceNumber,
        invoiceDate: parsed.invoiceDate,
        dueDate: parsed.dueDate,
        subtotalAmount: formatScaledDecimal(subtotalPaise, 2),
        taxAmount: formatScaledDecimal(taxPaise, 2),
        otherCharges: parsed.otherCharges,
        totalAmount: formatScaledDecimal(totalPaise, 2),
        matchStatus: overallMatchStatus,
        status: invoiceStatus,
        apPostingStatus: "pending_phase_15_accounts",
        discrepancySummary: allReasons.length > 0 ? allReasons.join(" | ") : null,
        createdBy: ctx.user.userId,
      })
      .returning();

    for (const item of preparedLines) {
      await tx.insert(supplierInvoiceLines).values({
        organizationId: ctx.organizationId,
        supplierInvoiceId: invoice.id,
        purchaseOrderLineId: item.poLine.id,
        productId: item.poLine.productId,
        billedQuantity: item.billedQuantity,
        billedUnitPrice: item.billedUnitPrice,
        taxAmount: item.taxAmount,
        lineTotal: item.lineTotal,
      });

      await tx
        .update(purchaseOrderLines)
        .set({ billedQuantity: item.newBilledQty })
        .where(eq(purchaseOrderLines.id, item.poLine.id));
    }

    if (parsed.goodsReceiptIds.length > 0) {
      await tx.insert(invoiceReceiptAllocations).values(
        [...new Set(parsed.goodsReceiptIds)].map((grnId) => ({
          organizationId: ctx.organizationId,
          supplierInvoiceId: invoice.id,
          goodsReceiptId: grnId,
          allocatedAmount: formatScaledDecimal(totalPaise, 2),
        }))
      );
    }

    if (overallMatchStatus !== "matched") {
      await tx.insert(procurementDiscrepancies).values({
        organizationId: ctx.organizationId,
        supplierId: po.supplierId,
        purchaseOrderId: po.id,
        supplierInvoiceId: invoice.id,
        discrepancyType:
          overallMatchStatus === "price_mismatch"
            ? "price_variance"
            : overallMatchStatus === "tax_mismatch"
              ? "tax_variance"
              : "short_receipt",
        description: allReasons.join(" | "),
        status: "open",
      });
    }

    return invoice;
  });

  await recordSecurityEvent({
    eventType: "factory.purchase.invoice.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: {
      invoiceId: created.id,
      matchStatus: created.matchStatus,
    },
  });
  revalidatePurchasePaths();
  return created;
}

export async function listDiscrepancies(organizationId: string) {
  const db = getDb();
  return db
    .select({
      id: procurementDiscrepancies.id,
      supplierId: procurementDiscrepancies.supplierId,
      supplierName: suppliers.legalName,
      purchaseOrderId: procurementDiscrepancies.purchaseOrderId,
      discrepancyType: procurementDiscrepancies.discrepancyType,
      description: procurementDiscrepancies.description,
      varianceAmount: procurementDiscrepancies.varianceAmount,
      status: procurementDiscrepancies.status,
      resolutionNotes: procurementDiscrepancies.resolutionNotes,
      createdAt: procurementDiscrepancies.createdAt,
    })
    .from(procurementDiscrepancies)
    .innerJoin(suppliers, eq(procurementDiscrepancies.supplierId, suppliers.id))
    .where(eq(procurementDiscrepancies.organizationId, organizationId))
    .orderBy(desc(procurementDiscrepancies.createdAt))
    .limit(100);
}

export async function createDiscrepancy(ctx: FactoryContext, input: unknown) {
  const parsed = createDiscrepancySchema.parse(input);
  const db = getDb();

  const [created] = await db
    .insert(procurementDiscrepancies)
    .values({
      organizationId: ctx.organizationId,
      supplierId: parsed.supplierId,
      purchaseOrderId: parsed.purchaseOrderId || null,
      goodsReceiptId: parsed.goodsReceiptId || null,
      supplierInvoiceId: parsed.supplierInvoiceId || null,
      discrepancyType: parsed.discrepancyType,
      description: parsed.description,
      varianceAmount: parsed.varianceAmount ?? null,
      status: "open",
    })
    .returning();

  revalidatePurchasePaths();
  return created;
}

export async function resolveDiscrepancy(ctx: FactoryContext, input: unknown) {
  const parsed = resolveDiscrepancySchema.parse(input);
  const db = getDb();

  const [updated] = await db
    .update(procurementDiscrepancies)
    .set({
      status: parsed.status,
      resolutionNotes: parsed.resolutionNotes,
      resolvedBy: ctx.user.userId,
      resolvedAt: new Date(),
    })
    .where(
      and(
        eq(procurementDiscrepancies.organizationId, ctx.organizationId),
        eq(procurementDiscrepancies.id, parsed.discrepancyId)
      )
    )
    .returning();

  if (!updated) {
    throw new NotFoundError("Discrepancy record not found.");
  }

  revalidatePurchasePaths();
  return updated;
}

export async function getPurchaseApprovalsQueue(organizationId: string) {
  const db = getDb();
  const [pendingSuppliers, pendingRequisitions, pendingOrders] = await Promise.all([
    db
      .select()
      .from(suppliers)
      .where(
        and(eq(suppliers.organizationId, organizationId), eq(suppliers.status, "pending_approval"))
      )
      .orderBy(desc(suppliers.createdAt)),
    db
      .select()
      .from(purchaseRequisitions)
      .where(
        and(
          eq(purchaseRequisitions.organizationId, organizationId),
          eq(purchaseRequisitions.status, "pending_approval")
        )
      )
      .orderBy(desc(purchaseRequisitions.createdAt)),
    db
      .select({
        id: purchaseOrders.id,
        poNumber: purchaseOrders.poNumber,
        supplierName: suppliers.legalName,
        orderDate: purchaseOrders.orderDate,
        grandTotal: purchaseOrders.grandTotal,
        status: purchaseOrders.status,
      })
      .from(purchaseOrders)
      .innerJoin(suppliers, eq(purchaseOrders.supplierId, suppliers.id))
      .where(
        and(
          eq(purchaseOrders.organizationId, organizationId),
          eq(purchaseOrders.status, "pending_approval")
        )
      )
      .orderBy(desc(purchaseOrders.createdAt)),
  ]);

  return { pendingSuppliers, pendingRequisitions, pendingOrders };
}

export async function searchVariantsForProduct(organizationId: string, productId: string) {
  const db = getDb();
  return db
    .select({
      id: productVariants.id,
      sku: productVariants.sku,
      variantName: productVariants.variantName,
    })
    .from(productVariants)
    .where(
      and(
        eq(productVariants.organizationId, organizationId),
        eq(productVariants.productId, productId)
      )
    )
    .orderBy(asc(productVariants.sku));
}
