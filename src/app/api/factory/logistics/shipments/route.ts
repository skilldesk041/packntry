import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createShipmentFromFulfillment,
  getShipmentDetail,
  listShipments,
  transitionShipmentStatus,
} from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.LOGISTICS_VIEW);
    const id = new URL(request.url).searchParams.get("id");
    if (id) {
      const detail = await getShipmentDetail(ctx.organizationId, id);
      return NextResponse.json(detail);
    }
    const items = await listShipments(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.LOGISTICS_SHIPMENTS_CREATE);
    const body = (await request.json()) as unknown;
    const shipment = await createShipmentFromFulfillment(ctx, body);
    return NextResponse.json({ shipment }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.LOGISTICS_STATUS_UPDATE);
    const body = (await request.json()) as unknown;
    const shipment = await transitionShipmentStatus(ctx, body);
    return NextResponse.json({ shipment });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
