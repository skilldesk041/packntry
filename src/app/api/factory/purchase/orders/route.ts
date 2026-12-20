import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createPurchaseOrder,
  getPurchaseOrderDetail,
  listPurchaseOrders,
  updatePurchaseOrderStatus,
} from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_ORDERS_READ);
    const url = new URL(request.url);
    const poId = url.searchParams.get("id");
    if (poId) {
      const detail = await getPurchaseOrderDetail(ctx.organizationId, poId);
      return NextResponse.json(detail);
    }
    const items = await listPurchaseOrders(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_ORDERS_CREATE);
    const body = (await request.json()) as unknown;
    const order = await createPurchaseOrder(ctx, body);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as { status?: string };
    const perm =
      body.status === "approved"
        ? PERMISSION_CODES.FACTORY_PURCHASE_ORDERS_APPROVE
        : body.status === "cancelled"
          ? PERMISSION_CODES.FACTORY_PURCHASE_ORDERS_CANCEL
          : PERMISSION_CODES.FACTORY_PURCHASE_ORDERS_UPDATE;
    const ctx = await requireFactoryContext(perm);
    const order = await updatePurchaseOrderStatus(ctx, body);
    return NextResponse.json({ order });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
