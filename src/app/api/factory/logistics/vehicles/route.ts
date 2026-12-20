import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createDeliveryVehicle,
  listDeliveryVehicles,
} from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.LOGISTICS_VIEW);
    const items = await listDeliveryVehicles(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.LOGISTICS_VEHICLES_MANAGE);
    const body = (await request.json()) as unknown;
    const vehicle = await createDeliveryVehicle(ctx, body);
    return NextResponse.json({ vehicle }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
