import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  completeShipmentDelivery,
  recordFailedDeliveryAttempt,
} from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.LOGISTICS_DELIVERY_COMPLETE);
    const body = (await request.json()) as unknown;
    const pod = await completeShipmentDelivery(ctx, body);
    return NextResponse.json({ pod }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.LOGISTICS_REATTEMPT_MANAGE);
    const body = (await request.json()) as unknown;
    const attempt = await recordFailedDeliveryAttempt(ctx, body);
    return NextResponse.json({ attempt });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
