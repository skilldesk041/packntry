import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  allocateFulfillmentOrder,
  cancelFulfillmentOrder,
  createFulfillmentOrder,
  getFulfillmentOrderDetail,
  listFulfillmentOrders,
} from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_FULFILLMENT_VIEW);
    const id = new URL(request.url).searchParams.get("id");
    if (id) {
      const detail = await getFulfillmentOrderDetail(ctx.organizationId, id);
      return NextResponse.json(detail);
    }
    const items = await listFulfillmentOrders(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_FULFILLMENT_ALLOCATE);
    const body = (await request.json()) as unknown;
    const order = await createFulfillmentOrder(ctx, body);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: "allocate" | "cancel";
      fulfillmentOrderId?: string;
      reason?: string;
    };
    if (body.action === "cancel" && body.fulfillmentOrderId) {
      const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_FULFILLMENT_CANCEL);
      const order = await cancelFulfillmentOrder(
        ctx,
        body.fulfillmentOrderId,
        body.reason || "Cancelled by warehouse operations"
      );
      return NextResponse.json({ order });
    }
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_FULFILLMENT_ALLOCATE);
    const order = await allocateFulfillmentOrder(ctx, body);
    return NextResponse.json({ order });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
