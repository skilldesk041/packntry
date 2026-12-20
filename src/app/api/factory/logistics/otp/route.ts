import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { generateShipmentDeliveryOtp } from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.LOGISTICS_DELIVERY_VERIFY);
    const body = (await request.json()) as { shipmentId?: string };
    if (!body.shipmentId) {
      return NextResponse.json({ error: "shipmentId is required." }, { status: 400 });
    }
    const result = await generateShipmentDeliveryOtp(ctx, body.shipmentId);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
