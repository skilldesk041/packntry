import { z } from "zod";
import {
  DELIVERY_FAILURE_REASONS,
  DELIVERY_PARTNER_TYPES,
  RATE_PRICING_METHODS,
  SHIPMENT_STATUSES,
  VEHICLE_TYPES,
} from "@/server/db/schema";

const decimalSchema = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).trim())
  .refine((v) => /^\d+(?:\.\d{1,6})?$/.test(v), "Must be a valid non-negative decimal.");

const positiveDecimalSchema = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).trim())
  .refine(
    (v) => /^\d+(?:\.\d{1,6})?$/.test(v) && Number(v) > 0,
    "Must be a valid positive number."
  );

const pinCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "PIN code must be 6 digits.");

export const createServiceAreaSchema = z.object({
  warehouseId: z.string().uuid().optional().nullable(),
  country: z.string().trim().min(2).max(80).default("India"),
  state: z.string().trim().min(2).max(80),
  district: z.string().trim().max(80).optional().nullable(),
  city: z.string().trim().min(2).max(80),
  pinCode: pinCodeSchema,
  estimatedDays: z.coerce.number().int().min(1).max(60).default(3),
  minOrderValue: decimalSchema.default("0"),
  maxWeightKg: decimalSchema.optional().nullable(),
  codAvailable: z.boolean().default(true),
  isRemoteArea: z.boolean().default(false),
  remoteSurcharge: decimalSchema.default("0"),
  isServiceable: z.boolean().default(true),
});

export const createShippingRateRuleSchema = z.object({
  name: z.string().trim().min(2).max(120),
  pricingMethod: z.enum(RATE_PRICING_METHODS).default("weight"),
  baseCharge: decimalSchema.default("0"),
  perKgRate: decimalSchema.default("0"),
  codHandlingFee: decimalSchema.default("0"),
  freeShippingThreshold: decimalSchema.optional().nullable(),
});

export const createDeliveryPartnerSchema = z.object({
  partnerCode: z.string().trim().min(2).max(60),
  name: z.string().trim().min(2).max(160),
  contactPhone: z.string().trim().min(8).max(20),
  userId: z.string().uuid().optional().nullable(),
  employeeId: z.string().uuid().optional().nullable(),
  partnerType: z.enum(DELIVERY_PARTNER_TYPES).default("manufacturer_team"),
  supportedPinCodes: z.array(pinCodeSchema).optional().default([]),
  codEligible: z.boolean().default(true),
  isAvailable: z.boolean().default(true),
  isActive: z.boolean().default(true),
});

export const createDeliveryVehicleSchema = z.object({
  registrationRef: z.string().trim().min(2).max(60),
  vehicleType: z.enum(VEHICLE_TYPES).default("delivery_van"),
  maxLoadKg: positiveDecimalSchema,
  assignedDriverId: z.string().uuid().optional().nullable(),
});

export const createShipmentSchema = z.object({
  fulfillmentOrderId: z.string().uuid(),
  recipientName: z.string().trim().min(2).max(160),
  recipientPhone: z.string().trim().min(8).max(20),
  destinationAddress: z.string().trim().min(5).max(500),
  destinationPinCode: pinCodeSchema,
  deliveryInstructions: z.string().trim().max(500).optional().nullable(),
  actualWeightKg: positiveDecimalSchema,
  volumetricWeightKg: decimalSchema.default("0"),
  orderValue: decimalSchema.default("0"),
  actualDeliveryCost: decimalSchema.default("0"),
  idempotencyKey: z.string().trim().min(4).max(160),
});

export const assignShipmentSchema = z.object({
  shipmentId: z.string().uuid(),
  partnerId: z.string().uuid(),
  vehicleId: z.string().uuid().optional().nullable(),
});

export const transitionShipmentSchema = z.object({
  shipmentId: z.string().uuid(),
  toStatus: z.enum(SHIPMENT_STATUSES),
  reason: z.string().trim().max(500).optional().nullable(),
  source: z.string().trim().max(60).default("internal"),
});

export const completeDeliverySchema = z.object({
  shipmentId: z.string().uuid(),
  recipientName: z.string().trim().min(2).max(160),
  otp: z.string().trim().length(6).optional().nullable(),
  verificationMethod: z.enum(["otp", "manual_ack"]).default("otp"),
  codCollectedAmount: decimalSchema.optional().nullable(),
  codCollectionMethod: z.string().trim().max(40).default("cash"),
  notes: z.string().trim().max(500).optional().nullable(),
  idempotencyKey: z.string().trim().min(4).max(160),
});

export const recordFailedDeliverySchema = z.object({
  shipmentId: z.string().uuid(),
  failureReason: z.enum(DELIVERY_FAILURE_REASONS),
  notes: z.string().trim().max(500).optional().nullable(),
  nextScheduledDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable(),
});

export const createRtoSchema = z.object({
  shipmentId: z.string().uuid(),
  rtoReason: z.string().trim().min(3).max(500),
  returnShippingCost: decimalSchema.default("0"),
});

export const reconcileCodSchema = z.object({
  codCollectionId: z.string().uuid(),
  reconciledAmount: decimalSchema,
  notes: z.string().trim().max(500).optional().nullable(),
});
