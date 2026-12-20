import "server-only";
import crypto from "node:crypto";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import { ManualManufacturerCourierAdapter } from "@/modules/manufacturing/courier-adapter";
import {
  calculateShippingQuote,
  computeChargeableWeightKg,
  computeCodDiscrepancy,
  generateSecureOtp,
  isShipmentTransitionValid,
  shouldIgnoreOutOfOrderWebhook,
  verifySecureOtp,
} from "@/modules/manufacturing/logistics-math";
import { sanitizeCsvCell } from "@/modules/manufacturing/product-math";
import {
  buildSequenceCode,
  formatScaledDecimal,
  parseScaledDecimal,
} from "@/modules/manufacturing/purchase-math";
import { recordSecurityEvent } from "@/server/auth/audit";
import { getDb } from "@/server/db/client";
import {
  codCollections,
  codReconciliations,
  deliveryAssignments,
  deliveryAttempts,
  deliveryPartners,
  deliveryRuns,
  deliveryVehicles,
  deliveryVerifications,
  fulfillmentOrders,
  fulfillmentPackages,
  proofOfDelivery,
  rtoShipments,
  serviceAreas,
  shipmentEvents,
  shipmentPackages,
  shipments,
  shippingRateRules,
} from "@/server/db/schema";
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import {
  assignShipmentSchema,
  completeDeliverySchema,
  createDeliveryPartnerSchema,
  createDeliveryVehicleSchema,
  createRtoSchema,
  createServiceAreaSchema,
  createShipmentSchema,
  createShippingRateRuleSchema,
  reconcileCodSchema,
  recordFailedDeliverySchema,
  transitionShipmentSchema,
} from "@/validations/logistics";

type DbTx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

async function reserveLogisticsSequence(
  tx: DbTx,
  organizationId: string,
  column: "next_shipment_seq" | "next_delivery_run_seq" | "next_cod_collection_seq" | "next_rto_seq"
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

function revalidateLogisticsPaths() {
  revalidatePath("/factory/logistics");
  revalidatePath("/factory/logistics/shipments");
  revalidatePath("/factory/logistics/partners");
  revalidatePath("/factory/logistics/vehicles");
  revalidatePath("/factory/logistics/runs");
  revalidatePath("/factory/logistics/service-areas");
  revalidatePath("/factory/logistics/rates");
  revalidatePath("/factory/logistics/cod");
  revalidatePath("/factory/logistics/rto");
  revalidatePath("/factory/logistics/reports");
  revalidatePath("/delivery");
}

/**
 * Scenario S: Enforces delivery partner isolation so Partner A cannot access Partner B's shipments.
 */
export async function assertDeliveryPartnerShipmentAccess(
  organizationId: string,
  userId: string,
  shipmentId: string
): Promise<void> {
  const db = getDb();
  const [partner] = await db
    .select()
    .from(deliveryPartners)
    .where(
      and(eq(deliveryPartners.organizationId, organizationId), eq(deliveryPartners.userId, userId))
    )
    .limit(1);

  if (!partner) {
    return;
  }

  const [shipment] = await db
    .select({ assignedPartnerId: shipments.assignedPartnerId })
    .from(shipments)
    .where(and(eq(shipments.organizationId, organizationId), eq(shipments.id, shipmentId)))
    .limit(1);
  if (!shipment) throw new NotFoundError("Shipment not found.");

  if (shipment.assignedPartnerId !== partner.id) {
    throw new AuthorizationError(
      "Access denied: shipment is not assigned to your partner profile."
    );
  }
}

export async function getLogisticsDashboardSummary(organizationId: string) {
  const db = getDb();
  const [shipRows, partnerRows, codRows, attemptRows, rtoRows] = await Promise.all([
    db
      .select()
      .from(shipments)
      .where(eq(shipments.organizationId, organizationId))
      .orderBy(desc(shipments.createdAt)),
    db.select().from(deliveryPartners).where(eq(deliveryPartners.organizationId, organizationId)),
    db.select().from(codCollections).where(eq(codCollections.organizationId, organizationId)),
    db.select().from(deliveryAttempts).where(eq(deliveryAttempts.organizationId, organizationId)),
    db.select().from(rtoShipments).where(eq(rtoShipments.organizationId, organizationId)),
  ]);

  let totalShippingRevenue2 = BigInt(0);
  let totalActualCost2 = BigInt(0);
  let codPendingCollection2 = BigInt(0);
  for (const s of shipRows) {
    totalShippingRevenue2 += parseScaledDecimal(s.customerShippingCharge, 2);
    totalActualCost2 += parseScaledDecimal(s.actualDeliveryCost, 2);
    if (
      s.paymentMethod === "cod" &&
      !["delivered", "closed", "cancelled", "returned_to_origin"].includes(s.status)
    ) {
      codPendingCollection2 += parseScaledDecimal(s.codAmount, 2);
    }
  }

  let codCollected2 = BigInt(0);
  let codPendingSettlement2 = BigInt(0);
  for (const c of codRows) {
    codCollected2 += parseScaledDecimal(c.collectedAmount, 2);
    if (c.settlementStatus === "pending_settlement") {
      codPendingSettlement2 += parseScaledDecimal(c.collectedAmount, 2);
    }
  }

  const deliveredCount = shipRows.filter((s) => ["delivered", "closed"].includes(s.status)).length;
  const terminalCount = shipRows.filter((s) =>
    ["delivered", "closed", "returned_to_origin"].includes(s.status)
  ).length;
  const successRate = terminalCount > 0 ? Math.round((deliveredCount / terminalCount) * 100) : 100;

  return {
    totalShipments: shipRows.length,
    awaitingAssignment: shipRows.filter((s) => s.status === "ready_for_pickup").length,
    awaitingPickup: shipRows.filter((s) => s.status === "assigned").length,
    pickedUp: shipRows.filter((s) => s.status === "picked_up").length,
    inTransit: shipRows.filter((s) => s.status === "in_transit").length,
    outForDelivery: shipRows.filter((s) => s.status === "out_for_delivery").length,
    delivered: deliveredCount,
    failedAttempts: attemptRows.filter((a) => a.outcome === "failed").length,
    rtoCount: rtoRows.length,
    activePartners: partnerRows.filter((p) => p.isActive).length,
    availablePartners: partnerRows.filter((p) => p.isActive && p.isAvailable).length,
    totalShippingCharges: formatScaledDecimal(totalShippingRevenue2, 2),
    totalActualDeliveryCost: formatScaledDecimal(totalActualCost2, 2),
    codPendingCollection: formatScaledDecimal(codPendingCollection2, 2),
    codCollected: formatScaledDecimal(codCollected2, 2),
    codPendingSettlement: formatScaledDecimal(codPendingSettlement2, 2),
    deliverySuccessRatePercent: successRate,
    recentShipments: shipRows.slice(0, 8),
  };
}

export async function listServiceAreas(organizationId: string) {
  const db = getDb();
  return db
    .select()
    .from(serviceAreas)
    .where(eq(serviceAreas.organizationId, organizationId))
    .orderBy(asc(serviceAreas.pinCode));
}

export async function createServiceArea(ctx: FactoryContext, input: unknown) {
  const parsed = createServiceAreaSchema.parse(input);
  const db = getDb();
  const [created] = await db
    .insert(serviceAreas)
    .values({
      organizationId: ctx.organizationId,
      warehouseId: parsed.warehouseId || null,
      country: parsed.country,
      state: parsed.state,
      district: parsed.district || null,
      city: parsed.city,
      pinCode: parsed.pinCode,
      estimatedDays: parsed.estimatedDays,
      minOrderValue: parsed.minOrderValue,
      maxWeightKg: parsed.maxWeightKg || null,
      codAvailable: parsed.codAvailable,
      isRemoteArea: parsed.isRemoteArea,
      remoteSurcharge: parsed.remoteSurcharge,
      isServiceable: parsed.isServiceable,
    })
    .returning();
  revalidateLogisticsPaths();
  return created;
}

export async function listShippingRateRules(organizationId: string) {
  const db = getDb();
  return db
    .select()
    .from(shippingRateRules)
    .where(eq(shippingRateRules.organizationId, organizationId))
    .orderBy(desc(shippingRateRules.createdAt));
}

export async function createShippingRateRule(ctx: FactoryContext, input: unknown) {
  const parsed = createShippingRateRuleSchema.parse(input);
  const db = getDb();
  const [created] = await db
    .insert(shippingRateRules)
    .values({
      organizationId: ctx.organizationId,
      name: parsed.name,
      pricingMethod: parsed.pricingMethod,
      baseCharge: parsed.baseCharge,
      perKgRate: parsed.perKgRate,
      codHandlingFee: parsed.codHandlingFee,
      freeShippingThreshold: parsed.freeShippingThreshold || null,
    })
    .returning();
  revalidateLogisticsPaths();
  return created;
}

export async function listDeliveryPartners(organizationId: string) {
  const db = getDb();
  return db
    .select()
    .from(deliveryPartners)
    .where(eq(deliveryPartners.organizationId, organizationId))
    .orderBy(asc(deliveryPartners.partnerCode));
}

export async function createDeliveryPartner(ctx: FactoryContext, input: unknown) {
  const parsed = createDeliveryPartnerSchema.parse(input);
  const db = getDb();
  const [created] = await db
    .insert(deliveryPartners)
    .values({
      organizationId: ctx.organizationId,
      userId: parsed.userId || null,
      employeeId: parsed.employeeId || null,
      partnerCode: parsed.partnerCode.toUpperCase(),
      name: parsed.name,
      contactPhone: parsed.contactPhone,
      partnerType: parsed.partnerType,
      supportedPinCodes: parsed.supportedPinCodes,
      codEligible: parsed.codEligible,
      isAvailable: parsed.isAvailable,
      isActive: parsed.isActive,
    })
    .returning();
  revalidateLogisticsPaths();
  return created;
}

export async function listDeliveryVehicles(organizationId: string) {
  const db = getDb();
  return db
    .select()
    .from(deliveryVehicles)
    .where(eq(deliveryVehicles.organizationId, organizationId))
    .orderBy(asc(deliveryVehicles.registrationRef));
}

export async function createDeliveryVehicle(ctx: FactoryContext, input: unknown) {
  const parsed = createDeliveryVehicleSchema.parse(input);
  const db = getDb();
  const [created] = await db
    .insert(deliveryVehicles)
    .values({
      organizationId: ctx.organizationId,
      registrationRef: parsed.registrationRef.toUpperCase(),
      vehicleType: parsed.vehicleType,
      maxLoadKg: parsed.maxLoadKg,
      assignedDriverId: parsed.assignedDriverId || null,
    })
    .returning();
  revalidateLogisticsPaths();
  return created;
}

/**
 * Scenarios A, B, C, D & E:
 * Creates a shipment from a verified dispatch-ready or handed-over fulfillment record,
 * validates PIN-code serviceability, calculates server-side shipping quote, and prevents duplicates.
 */
export async function createShipmentFromFulfillment(ctx: FactoryContext, input: unknown) {
  const parsed = createShipmentSchema.parse(input);
  const db = getDb();

  const [existing] = await db
    .select()
    .from(shipments)
    .where(
      and(
        eq(shipments.organizationId, ctx.organizationId),
        eq(shipments.idempotencyKey, parsed.idempotencyKey)
      )
    )
    .limit(1);
  if (existing) {
    return existing;
  }

  const [fulfillment] = await db
    .select()
    .from(fulfillmentOrders)
    .where(
      and(
        eq(fulfillmentOrders.organizationId, ctx.organizationId),
        eq(fulfillmentOrders.id, parsed.fulfillmentOrderId)
      )
    )
    .limit(1);
  if (!fulfillment || !fulfillment.warehouseId) {
    throw new NotFoundError("Fulfillment order not found.");
  }
  if (!["dispatch_ready", "handed_over"].includes(fulfillment.status)) {
    throw new ConflictError(
      "Shipments can only be created from verified dispatch-ready or handed-over fulfillments."
    );
  }

  const [area] = await db
    .select()
    .from(serviceAreas)
    .where(
      and(
        eq(serviceAreas.organizationId, ctx.organizationId),
        eq(serviceAreas.pinCode, parsed.destinationPinCode),
        eq(serviceAreas.isServiceable, true)
      )
    )
    .limit(1);
  if (!area) {
    throw new ValidationError(
      `Destination PIN code ${parsed.destinationPinCode} is not serviceable.`
    );
  }

  if (fulfillment.paymentMethod === "cod" && !area.codAvailable) {
    throw new ValidationError(
      `Cash on Delivery is not available for PIN code ${parsed.destinationPinCode}.`
    );
  }

  const [rateRule] = await db
    .select()
    .from(shippingRateRules)
    .where(
      and(
        eq(shippingRateRules.organizationId, ctx.organizationId),
        eq(shippingRateRules.isActive, true)
      )
    )
    .orderBy(desc(shippingRateRules.createdAt))
    .limit(1);

  const chargeableWeightKg = computeChargeableWeightKg(
    parsed.actualWeightKg,
    parsed.volumetricWeightKg
  );
  const quote = calculateShippingQuote({
    chargeableWeightKg,
    baseCharge: rateRule?.baseCharge ?? "0",
    perKgRate: rateRule?.perKgRate ?? "0",
    orderValue: parsed.orderValue,
    freeShippingThreshold: rateRule?.freeShippingThreshold ?? null,
    isCod: fulfillment.paymentMethod === "cod",
    codHandlingFee: rateRule?.codHandlingFee ?? "0",
    isRemoteArea: area.isRemoteArea,
    remoteSurcharge: area.remoteSurcharge,
  });

  const pkgRows = await db
    .select()
    .from(fulfillmentPackages)
    .where(eq(fulfillmentPackages.fulfillmentOrderId, fulfillment.id));

  const created = await db.transaction(async (tx) => {
    const seq = await reserveLogisticsSequence(tx, ctx.organizationId, "next_shipment_seq");
    const shipmentNumber = buildSequenceCode("SHP", seq);
    const trackingNumber = `TRK-${shipmentNumber}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const trackingToken = crypto.randomBytes(16).toString("hex");

    const adapter = new ManualManufacturerCourierAdapter();
    const booked = await adapter.bookShipment(shipmentNumber, {
      originPinCode: "000000",
      destinationPinCode: parsed.destinationPinCode,
      chargeableWeightKg,
    });

    const etaDate = new Date(Date.now() + area.estimatedDays * 86400000).toISOString().slice(0, 10);

    const [ship] = await tx
      .insert(shipments)
      .values({
        organizationId: ctx.organizationId,
        warehouseId: fulfillment.warehouseId!,
        fulfillmentOrderId: fulfillment.id,
        shipmentNumber,
        trackingNumber,
        trackingToken,
        externalTrackingNumber: booked.externalTrackingNumber,
        sourceOrderNumber: fulfillment.sourceOrderNumber,
        recipientName: parsed.recipientName,
        recipientPhone: parsed.recipientPhone,
        destinationAddress: parsed.destinationAddress,
        destinationPinCode: parsed.destinationPinCode,
        deliveryInstructions: parsed.deliveryInstructions || null,
        packageCount: Math.max(1, pkgRows.length),
        actualWeightKg: parsed.actualWeightKg,
        volumetricWeightKg: parsed.volumetricWeightKg,
        chargeableWeightKg,
        customerShippingCharge: quote.totalCustomerCharge,
        actualDeliveryCost: parsed.actualDeliveryCost,
        paymentMethod: fulfillment.paymentMethod,
        codAmount: fulfillment.codAmount,
        estimatedDeliveryDate: etaDate,
        status: "ready_for_pickup",
        idempotencyKey: parsed.idempotencyKey,
        createdBy: ctx.user.userId,
      })
      .returning();

    for (const pkg of pkgRows) {
      await tx.insert(shipmentPackages).values({
        organizationId: ctx.organizationId,
        shipmentId: ship.id,
        packageId: pkg.id,
      });
    }

    await tx.insert(shipmentEvents).values({
      organizationId: ctx.organizationId,
      shipmentId: ship.id,
      previousStatus: null,
      newStatus: "ready_for_pickup",
      actorUserId: ctx.user.userId,
      source: "internal",
      reason: `Shipment created from fulfillment ${fulfillment.fulfillmentNumber}`,
    });

    return ship;
  });

  await recordSecurityEvent({
    eventType: "factory.logistics.shipment.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { shipmentId: created.id, shipmentNumber: created.shipmentNumber },
  });
  revalidateLogisticsPaths();
  return created;
}

/**
 * Scenarios F & G: Assigns shipment to an active, available delivery partner and optional vehicle.
 */
export async function assignDeliveryPartner(ctx: FactoryContext, input: unknown) {
  const parsed = assignShipmentSchema.parse(input);
  const db = getDb();

  const [partner] = await db
    .select()
    .from(deliveryPartners)
    .where(
      and(
        eq(deliveryPartners.organizationId, ctx.organizationId),
        eq(deliveryPartners.id, parsed.partnerId)
      )
    )
    .limit(1);
  if (!partner || !partner.isActive || !partner.isAvailable) {
    throw new ConflictError("Delivery partner is inactive or unavailable.");
  }

  const [shipment] = await db
    .select()
    .from(shipments)
    .where(
      and(eq(shipments.organizationId, ctx.organizationId), eq(shipments.id, parsed.shipmentId))
    )
    .limit(1);
  if (!shipment) throw new NotFoundError("Shipment not found.");

  if (parsed.vehicleId) {
    const [vehicle] = await db
      .select()
      .from(deliveryVehicles)
      .where(
        and(
          eq(deliveryVehicles.organizationId, ctx.organizationId),
          eq(deliveryVehicles.id, parsed.vehicleId)
        )
      )
      .limit(1);
    if (!vehicle) throw new NotFoundError("Vehicle not found.");
    if (parseScaledDecimal(shipment.actualWeightKg, 3) > parseScaledDecimal(vehicle.maxLoadKg, 3)) {
      throw new ValidationError("Shipment weight exceeds assigned vehicle max load capacity.");
    }
  }

  const updated = await db.transaction(async (tx) => {
    await tx.insert(deliveryAssignments).values({
      organizationId: ctx.organizationId,
      shipmentId: shipment.id,
      partnerId: partner.id,
      vehicleId: parsed.vehicleId || null,
      assignedBy: ctx.user.userId,
    });

    const [saved] = await tx
      .update(shipments)
      .set({
        assignedPartnerId: partner.id,
        assignedVehicleId: parsed.vehicleId || null,
        status: "assigned",
        updatedAt: new Date(),
      })
      .where(eq(shipments.id, shipment.id))
      .returning();

    await tx.insert(shipmentEvents).values({
      organizationId: ctx.organizationId,
      shipmentId: shipment.id,
      previousStatus: shipment.status,
      newStatus: "assigned",
      actorUserId: ctx.user.userId,
      source: "internal",
      reason: `Assigned to delivery partner ${partner.partnerCode}`,
    });

    return saved;
  });

  revalidateLogisticsPaths();
  return updated;
}

/**
 * Scenarios H, I & U: Controlled shipment status transitions with out-of-order webhook protection.
 */
export async function transitionShipmentStatus(ctx: FactoryContext, input: unknown) {
  const parsed = transitionShipmentSchema.parse(input);
  await assertDeliveryPartnerShipmentAccess(ctx.organizationId, ctx.user.userId, parsed.shipmentId);
  const db = getDb();

  const [shipment] = await db
    .select()
    .from(shipments)
    .where(
      and(eq(shipments.organizationId, ctx.organizationId), eq(shipments.id, parsed.shipmentId))
    )
    .limit(1);
  if (!shipment) throw new NotFoundError("Shipment not found.");

  if (
    parsed.source === "webhook" &&
    shouldIgnoreOutOfOrderWebhook(shipment.status, parsed.toStatus)
  ) {
    return shipment;
  }

  if (!isShipmentTransitionValid(shipment.status, parsed.toStatus)) {
    throw new ConflictError(
      `Invalid shipment transition from '${shipment.status}' to '${parsed.toStatus}'.`
    );
  }

  const updated = await db.transaction(async (tx) => {
    const [saved] = await tx
      .update(shipments)
      .set({
        status: parsed.toStatus,
        pickedUpAt: parsed.toStatus === "picked_up" ? new Date() : shipment.pickedUpAt,
        updatedAt: new Date(),
      })
      .where(eq(shipments.id, shipment.id))
      .returning();

    await tx.insert(shipmentEvents).values({
      organizationId: ctx.organizationId,
      shipmentId: shipment.id,
      previousStatus: shipment.status,
      newStatus: parsed.toStatus,
      actorUserId: ctx.user.userId,
      source: parsed.source,
      reason: parsed.reason || null,
    });

    return saved;
  });

  revalidateLogisticsPaths();
  return updated;
}

/**
 * Scenarios J & K: Generates a cryptographically secure delivery OTP without exposing plaintext OTP to partners.
 */
export async function generateShipmentDeliveryOtp(ctx: FactoryContext, shipmentId: string) {
  const db = getDb();
  const [shipment] = await db
    .select()
    .from(shipments)
    .where(and(eq(shipments.organizationId, ctx.organizationId), eq(shipments.id, shipmentId)))
    .limit(1);
  if (!shipment) throw new NotFoundError("Shipment not found.");

  const { salt, hash } = generateSecureOtp();
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  const [created] = await db
    .insert(deliveryVerifications)
    .values({
      organizationId: ctx.organizationId,
      shipmentId: shipment.id,
      otpHash: hash,
      otpSalt: salt,
      expiresAt,
    })
    .returning();

  return {
    verificationId: created.id,
    expiresAt: created.expiresAt,
    notificationStatus: "not_sent_provider_unconfigured",
  };
}

/**
 * Scenarios J, K, L, M, N & R:
 * Idempotent delivery completion with OTP verification, Proof of Delivery, and COD collection.
 */
export async function completeShipmentDelivery(ctx: FactoryContext, input: unknown) {
  const parsed = completeDeliverySchema.parse(input);
  await assertDeliveryPartnerShipmentAccess(ctx.organizationId, ctx.user.userId, parsed.shipmentId);
  const db = getDb();

  const [existingPod] = await db
    .select()
    .from(proofOfDelivery)
    .where(
      and(
        eq(proofOfDelivery.organizationId, ctx.organizationId),
        eq(proofOfDelivery.idempotencyKey, parsed.idempotencyKey)
      )
    )
    .limit(1);
  if (existingPod) {
    return existingPod;
  }

  const [shipment] = await db
    .select()
    .from(shipments)
    .where(
      and(eq(shipments.organizationId, ctx.organizationId), eq(shipments.id, parsed.shipmentId))
    )
    .limit(1);
  if (!shipment) throw new NotFoundError("Shipment not found.");
  if (["delivered", "closed"].includes(shipment.status)) {
    throw new ConflictError("Shipment is already marked delivered.");
  }

  if (parsed.verificationMethod === "otp") {
    if (!parsed.otp) {
      throw new ValidationError("Delivery OTP is required for OTP verification.");
    }
    const [verif] = await db
      .select()
      .from(deliveryVerifications)
      .where(
        and(
          eq(deliveryVerifications.organizationId, ctx.organizationId),
          eq(deliveryVerifications.shipmentId, shipment.id),
          eq(deliveryVerifications.isUsed, false)
        )
      )
      .orderBy(desc(deliveryVerifications.createdAt))
      .limit(1);
    if (!verif) throw new ValidationError("No active delivery OTP found for shipment.");
    if (verif.expiresAt < new Date()) throw new ValidationError("Delivery OTP has expired.");
    if (verif.attemptsUsed >= verif.maxAttempts) {
      throw new ConflictError("Maximum OTP verification attempts exceeded.");
    }

    const valid = verifySecureOtp(parsed.otp, verif.otpSalt, verif.otpHash);
    if (!valid) {
      await db
        .update(deliveryVerifications)
        .set({ attemptsUsed: verif.attemptsUsed + 1 })
        .where(eq(deliveryVerifications.id, verif.id));
      throw new ValidationError("Invalid delivery OTP.");
    }

    await db
      .update(deliveryVerifications)
      .set({ isUsed: true, verifiedAt: new Date() })
      .where(eq(deliveryVerifications.id, verif.id));
  }

  if (shipment.paymentMethod === "cod") {
    if (!parsed.codCollectedAmount) {
      throw new ValidationError(
        "COD collected amount must be confirmed before completing delivery."
      );
    }
    const [existingCod] = await db
      .select()
      .from(codCollections)
      .where(eq(codCollections.shipmentId, shipment.id))
      .limit(1);
    if (!existingCod) {
      const { discrepancyAmount } = computeCodDiscrepancy(
        shipment.codAmount,
        parsed.codCollectedAmount
      );
      await db.transaction(async (tx) => {
        const seq = await reserveLogisticsSequence(
          tx,
          ctx.organizationId,
          "next_cod_collection_seq"
        );
        await tx.insert(codCollections).values({
          organizationId: ctx.organizationId,
          shipmentId: shipment.id,
          partnerId: shipment.assignedPartnerId,
          collectionNumber: buildSequenceCode("COD", seq),
          expectedAmount: shipment.codAmount,
          collectedAmount: parsed.codCollectedAmount!,
          discrepancyAmount,
          collectionMethod: parsed.codCollectionMethod,
          idempotencyKey: `cod-${parsed.idempotencyKey}`,
        });
      });
    }
  }

  const pod = await db.transaction(async (tx) => {
    const [savedPod] = await tx
      .insert(proofOfDelivery)
      .values({
        organizationId: ctx.organizationId,
        shipmentId: shipment.id,
        recipientName: parsed.recipientName,
        verificationMethod: parsed.verificationMethod,
        notes: parsed.notes || null,
        idempotencyKey: parsed.idempotencyKey,
        deliveredByUserId: ctx.user.userId,
      })
      .returning();

    await tx
      .update(shipments)
      .set({
        status: "delivered",
        deliveredAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(shipments.id, shipment.id));

    await tx.insert(shipmentEvents).values({
      organizationId: ctx.organizationId,
      shipmentId: shipment.id,
      previousStatus: shipment.status,
      newStatus: "delivered",
      actorUserId: ctx.user.userId,
      source: "internal",
      reason: `Delivered to ${parsed.recipientName}`,
    });

    return savedPod;
  });

  revalidateLogisticsPaths();
  return pod;
}

/**
 * Scenario O: Failed delivery & reattempt scheduling.
 */
export async function recordFailedDeliveryAttempt(ctx: FactoryContext, input: unknown) {
  const parsed = recordFailedDeliverySchema.parse(input);
  await assertDeliveryPartnerShipmentAccess(ctx.organizationId, ctx.user.userId, parsed.shipmentId);
  const db = getDb();

  const [shipment] = await db
    .select()
    .from(shipments)
    .where(
      and(eq(shipments.organizationId, ctx.organizationId), eq(shipments.id, parsed.shipmentId))
    )
    .limit(1);
  if (!shipment) throw new NotFoundError("Shipment not found.");
  if (shipment.attemptCount >= shipment.maxDeliveryAttempts) {
    throw new ConflictError("Maximum delivery attempts reached. Initiate RTO instead.");
  }

  const nextAttempt = shipment.attemptCount + 1;
  const nextStatus = parsed.nextScheduledDate ? "delivery_rescheduled" : "delivery_attempt_failed";

  const attempt = await db.transaction(async (tx) => {
    const [saved] = await tx
      .insert(deliveryAttempts)
      .values({
        organizationId: ctx.organizationId,
        shipmentId: shipment.id,
        partnerId: shipment.assignedPartnerId,
        attemptNumber: nextAttempt,
        outcome: "failed",
        failureReason: parsed.failureReason,
        notes: parsed.notes || null,
        nextScheduledDate: parsed.nextScheduledDate || null,
      })
      .returning();

    await tx
      .update(shipments)
      .set({
        attemptCount: nextAttempt,
        status: nextStatus,
        updatedAt: new Date(),
      })
      .where(eq(shipments.id, shipment.id));

    await tx.insert(shipmentEvents).values({
      organizationId: ctx.organizationId,
      shipmentId: shipment.id,
      previousStatus: shipment.status,
      newStatus: nextStatus,
      actorUserId: ctx.user.userId,
      source: "internal",
      reason: `Attempt #${nextAttempt} failed: ${parsed.failureReason}`,
    });

    return saved;
  });

  revalidateLogisticsPaths();
  return attempt;
}

/**
 * Scenario P: Initiates Return to Origin (RTO) without automatically restocking inventory.
 */
export async function initiateRtoShipment(ctx: FactoryContext, input: unknown) {
  const parsed = createRtoSchema.parse(input);
  const db = getDb();

  const [shipment] = await db
    .select()
    .from(shipments)
    .where(
      and(eq(shipments.organizationId, ctx.organizationId), eq(shipments.id, parsed.shipmentId))
    )
    .limit(1);
  if (!shipment) throw new NotFoundError("Shipment not found.");

  const created = await db.transaction(async (tx) => {
    const seq = await reserveLogisticsSequence(tx, ctx.organizationId, "next_rto_seq");
    const [rto] = await tx
      .insert(rtoShipments)
      .values({
        organizationId: ctx.organizationId,
        originalShipmentId: shipment.id,
        destinationWarehouseId: shipment.warehouseId,
        rtoNumber: buildSequenceCode("RTO", seq),
        rtoReason: parsed.rtoReason,
        returnShippingCost: parsed.returnShippingCost,
        status: "rto_requested",
        createdBy: ctx.user.userId,
      })
      .returning();

    await tx
      .update(shipments)
      .set({ status: "rto_initiated", updatedAt: new Date() })
      .where(eq(shipments.id, shipment.id));

    await tx.insert(shipmentEvents).values({
      organizationId: ctx.organizationId,
      shipmentId: shipment.id,
      previousStatus: shipment.status,
      newStatus: "rto_initiated",
      actorUserId: ctx.user.userId,
      source: "internal",
      reason: parsed.rtoReason,
    });

    return rto;
  });

  revalidateLogisticsPaths();
  return created;
}

export async function reconcileCodCollection(ctx: FactoryContext, input: unknown) {
  const parsed = reconcileCodSchema.parse(input);
  const db = getDb();

  const [col] = await db
    .select()
    .from(codCollections)
    .where(
      and(
        eq(codCollections.organizationId, ctx.organizationId),
        eq(codCollections.id, parsed.codCollectionId)
      )
    )
    .limit(1);
  if (!col) throw new NotFoundError("COD collection record not found.");

  const recon = await db.transaction(async (tx) => {
    const [saved] = await tx
      .insert(codReconciliations)
      .values({
        organizationId: ctx.organizationId,
        codCollectionId: col.id,
        reconciledAmount: parsed.reconciledAmount,
        reconciledBy: ctx.user.userId,
        notes: parsed.notes || null,
      })
      .returning();

    await tx
      .update(codCollections)
      .set({ settlementStatus: "reconciled" })
      .where(eq(codCollections.id, col.id));

    return saved;
  });

  revalidateLogisticsPaths();
  return recon;
}

export async function listShipments(organizationId: string) {
  const db = getDb();
  return db
    .select()
    .from(shipments)
    .where(eq(shipments.organizationId, organizationId))
    .orderBy(desc(shipments.createdAt))
    .limit(100);
}

export async function getShipmentDetail(organizationId: string, shipmentId: string) {
  const db = getDb();
  const [shipment] = await db
    .select()
    .from(shipments)
    .where(and(eq(shipments.organizationId, organizationId), eq(shipments.id, shipmentId)))
    .limit(1);
  if (!shipment) throw new NotFoundError("Shipment not found.");

  const [events, attempts, pod, cod, rto] = await Promise.all([
    db
      .select()
      .from(shipmentEvents)
      .where(eq(shipmentEvents.shipmentId, shipment.id))
      .orderBy(asc(shipmentEvents.eventTimestamp)),
    db
      .select()
      .from(deliveryAttempts)
      .where(eq(deliveryAttempts.shipmentId, shipment.id))
      .orderBy(asc(deliveryAttempts.attemptNumber)),
    db.select().from(proofOfDelivery).where(eq(proofOfDelivery.shipmentId, shipment.id)).limit(1),
    db.select().from(codCollections).where(eq(codCollections.shipmentId, shipment.id)).limit(1),
    db.select().from(rtoShipments).where(eq(rtoShipments.originalShipmentId, shipment.id)).limit(1),
  ]);

  return {
    shipment,
    events,
    attempts,
    pod: pod[0] ?? null,
    cod: cod[0] ?? null,
    rto: rto[0] ?? null,
  };
}

/**
 * Scenario T: Public tracking lookup requiring valid trackingNumber + trackingToken.
 * Strips all confidential PII (phones, full addresses, internal warehouse/partner details).
 */
export async function getPublicTrackingByToken(trackingNumber: string, token: string) {
  if (!trackingNumber.trim() || !token.trim()) {
    throw new AuthorizationError("Tracking number and verification token are required.");
  }
  const db = getDb();
  const [shipment] = await db
    .select()
    .from(shipments)
    .where(eq(shipments.trackingNumber, trackingNumber.trim()))
    .limit(1);
  if (!shipment) {
    throw new AuthorizationError("Tracking reference could not be verified.");
  }

  const expectedBuf = Buffer.from(shipment.trackingToken);
  const actualBuf = Buffer.from(token.trim());
  if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
    throw new AuthorizationError("Tracking reference could not be verified.");
  }

  const events = await db
    .select({
      status: shipmentEvents.newStatus,
      reason: shipmentEvents.reason,
      eventTimestamp: shipmentEvents.eventTimestamp,
    })
    .from(shipmentEvents)
    .where(eq(shipmentEvents.shipmentId, shipment.id))
    .orderBy(asc(shipmentEvents.eventTimestamp));

  return {
    trackingNumber: shipment.trackingNumber,
    orderReference: shipment.sourceOrderNumber,
    packageCount: shipment.packageCount,
    status: shipment.status,
    estimatedDeliveryDate: shipment.estimatedDeliveryDate,
    attemptCount: shipment.attemptCount,
    timeline: events,
  };
}

export async function listDeliveryRuns(organizationId: string) {
  const db = getDb();
  return db
    .select()
    .from(deliveryRuns)
    .where(eq(deliveryRuns.organizationId, organizationId))
    .orderBy(desc(deliveryRuns.createdAt))
    .limit(50);
}

export async function exportLogisticsShipmentsCsv(organizationId: string): Promise<string> {
  const rows = await listShipments(organizationId);
  const header = [
    "Shipment Number",
    "Tracking Number",
    "Order Ref",
    "Destination PIN",
    "Payment Method",
    "COD Amount",
    "Shipping Charge",
    "Status",
  ].join(",");

  const body = rows.map((r) =>
    [
      sanitizeCsvCell(r.shipmentNumber),
      sanitizeCsvCell(r.trackingNumber),
      sanitizeCsvCell(r.sourceOrderNumber),
      sanitizeCsvCell(r.destinationPinCode),
      sanitizeCsvCell(r.paymentMethod),
      sanitizeCsvCell(r.codAmount),
      sanitizeCsvCell(r.customerShippingCharge),
      sanitizeCsvCell(r.status),
    ].join(",")
  );
  return [header, ...body].join("\n");
}
