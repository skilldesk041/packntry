import crypto from "node:crypto";

export interface CourierQuoteRequest {
  originPinCode: string;
  destinationPinCode: string;
  chargeableWeightKg: string;
}

export interface CourierBookingResult {
  externalTrackingNumber: string;
  providerStatus: string;
}

export interface ShippingProviderAdapter {
  readonly providerCode: string;
  bookShipment(shipmentNumber: string, req: CourierQuoteRequest): Promise<CourierBookingResult>;
  cancelShipment(externalTrackingNumber: string): Promise<boolean>;
}

/**
 * Default manual & manufacturer-managed adapter requiring zero paid external APIs.
 */
export class ManualManufacturerCourierAdapter implements ShippingProviderAdapter {
  public readonly providerCode = "manufacturer_managed";

  async bookShipment(
    shipmentNumber: string,
    _req?: CourierQuoteRequest
  ): Promise<CourierBookingResult> {
    void _req;
    return {
      externalTrackingNumber: `INT-${shipmentNumber}`,
      providerStatus: "booked_internal",
    };
  }

  async cancelShipment(): Promise<boolean> {
    return true;
  }
}

export function verifyCourierWebhookSignature(
  payload: string,
  signatureHeader: string,
  secret: string
): boolean {
  if (!signatureHeader || !secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const actualBuf = Buffer.from(signatureHeader.trim());
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}
