import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { assignDeliveryPartner } from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.LOGISTICS_ASSIGNMENTS_MANAGE);
    const body = (await request.json()) as unknown;
    const shipment = await assignDeliveryPartner(ctx, body);
    return NextResponse.json({ shipment });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
