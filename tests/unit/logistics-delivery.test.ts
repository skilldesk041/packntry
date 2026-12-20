import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyCourierWebhookSignature } from "@/modules/manufacturing/courier-adapter";
import {
  calculateShippingQuote,
  computeChargeableWeightKg,
  computeCodDiscrepancy,
  computeVolumetricWeightKg,
  deriveOrderDeliveryProgress,
  generateSecureOtp,
  isShipmentTransitionValid,
  shouldIgnoreOutOfOrderWebhook,
  verifySecureOtp,
} from "@/modules/manufacturing/logistics-math";
import { PERMISSION_CODES, ROLE_PERMISSION_MATRIX } from "@/server/auth/constants";
import {
  assignShipmentSchema,
  completeDeliverySchema,
  createServiceAreaSchema,
  createShipmentSchema,
  reconcileCodSchema,
} from "@/validations/logistics";

describe("Phase 14 — Shipping, Logistics & Delivery Unit Suite (Scenarios A-V)", () => {
  it("Scenario C: computes volumetric weight, chargeable weight, and shipping rate quote accurately", () => {
    const vol = computeVolumetricWeightKg({
      lengthCm: 50,
      widthCm: 40,
      heightCm: 10,
      divisor: 5000,
    });
    expect(vol).toBe("4.000");

    const chargeable = computeChargeableWeightKg("5.000", vol);
    expect(chargeable).toBe("5.000");

    // ₹20/kg * 5kg = ₹100.00
    const quote = calculateShippingQuote({
      chargeableWeightKg: chargeable,
      baseCharge: "0",
      perKgRate: "20",
      orderValue: "500",
      isCod: false,
      codHandlingFee: "30",
      isRemoteArea: false,
      remoteSurcharge: "50",
    });
    expect(quote.baseShippingCharge).toBe("100.00");
    expect(quote.totalCustomerCharge).toBe("100.00");
    expect(quote.freeShippingApplied).toBe(false);

    const codRemote = calculateShippingQuote({
      chargeableWeightKg: "5.000",
      baseCharge: "0",
      perKgRate: "20",
      orderValue: "500",
      isCod: true,
      codHandlingFee: "30",
      isRemoteArea: true,
      remoteSurcharge: "50",
    });
    expect(codRemote.totalCustomerCharge).toBe("180.00");
  });

  it("Scenario J & K: generates cryptographic OTP and verifies with timing-safe scrypt hash", () => {
    const { otp, salt, hash } = generateSecureOtp();
    expect(otp).toMatch(/^\d{6}$/);
    expect(verifySecureOtp(otp, salt, hash)).toBe(true);
    expect(verifySecureOtp("000000", salt, hash)).toBe(false);
  });

  it("Scenario M & N: computes COD discrepancy cleanly", () => {
    const exact = computeCodDiscrepancy("2500.00", "2500.00");
    expect(exact.isExact).toBe(true);
    expect(exact.discrepancyAmount).toBe("0.00");

    const short = computeCodDiscrepancy("2500.00", "2400.00");
    expect(short.isExact).toBe(false);
    expect(short.discrepancyAmount).toBe("100.00");
  });

  it("Scenario Q: derives partial vs full order delivery across multi-shipment orders", () => {
    const partial = deriveOrderDeliveryProgress([
      { status: "delivered" },
      { status: "in_transit" },
    ]);
    expect(partial.status).toBe("partially_delivered");
    expect(partial.deliveredCount).toBe(1);

    const complete = deriveOrderDeliveryProgress([{ status: "delivered" }, { status: "closed" }]);
    expect(complete.status).toBe("delivered");
  });

  it("Scenario U: ignores out-of-order webhooks and enforces valid shipment transitions", () => {
    expect(shouldIgnoreOutOfOrderWebhook("delivered", "in_transit")).toBe(true);
    expect(shouldIgnoreOutOfOrderWebhook("out_for_delivery", "picked_up")).toBe(true);
    expect(shouldIgnoreOutOfOrderWebhook("picked_up", "in_transit")).toBe(false);

    expect(isShipmentTransitionValid("ready_for_pickup", "assigned")).toBe(true);
    expect(isShipmentTransitionValid("assigned", "picked_up")).toBe(true);
    expect(isShipmentTransitionValid("delivered", "cancelled")).toBe(false);
  });

  it("Verifies HMAC webhook signatures securely", () => {
    const payload = JSON.stringify({ event: "in_transit", tracking: "TRK-1" });
    const secret = "test-webhook-secret";
    const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
    expect(verifyCourierWebhookSignature(payload, sig, secret)).toBe(true);
    expect(verifyCourierWebhookSignature(payload, "bad-sig", secret)).toBe(false);
  });

  it("Validates Phase 14 Zod contracts and RBAC logistics permissions", () => {
    const uuid = "11111111-1111-4111-8111-111111111111";
    expect(
      createServiceAreaSchema.safeParse({
        state: "Maharashtra",
        city: "Pune",
        pinCode: "411001",
      }).success
    ).toBe(true);

    expect(
      createShipmentSchema.safeParse({
        fulfillmentOrderId: uuid,
        recipientName: "Aarav Traders",
        recipientPhone: "9876543210",
        destinationAddress: "12 MG Road, Pune",
        destinationPinCode: "411001",
        actualWeightKg: "5",
        idempotencyKey: "shp-1234",
      }).success
    ).toBe(true);

    expect(
      assignShipmentSchema.safeParse({
        shipmentId: uuid,
        partnerId: uuid,
      }).success
    ).toBe(true);

    expect(
      completeDeliverySchema.safeParse({
        shipmentId: uuid,
        recipientName: "Aarav",
        verificationMethod: "otp",
        otp: "123456",
        idempotencyKey: "pod-1234",
      }).success
    ).toBe(true);

    expect(
      reconcileCodSchema.safeParse({
        codCollectionId: uuid,
        reconciledAmount: "2500.00",
      }).success
    ).toBe(true);

    expect(ROLE_PERMISSION_MATRIX.factory_owner).toContain(
      PERMISSION_CODES.LOGISTICS_SETTINGS_MANAGE
    );
    expect(ROLE_PERMISSION_MATRIX.factory_manager).toContain(
      PERMISSION_CODES.LOGISTICS_COD_RECONCILE
    );
    expect(ROLE_PERMISSION_MATRIX.factory_employee).toContain(
      PERMISSION_CODES.LOGISTICS_DELIVERY_COMPLETE
    );
    expect(ROLE_PERMISSION_MATRIX.factory_employee).not.toContain(
      PERMISSION_CODES.LOGISTICS_SETTINGS_MANAGE
    );
  });
});
