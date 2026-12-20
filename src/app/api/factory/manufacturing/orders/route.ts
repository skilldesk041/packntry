import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  approveAndReserveManufacturingOrder,
  cancelManufacturingOrder,
  createManufacturingOrder,
  getManufacturingOrderDetail,
  listManufacturingOrders,
  reconcileOrderMaterials,
} from "@/modules/manufacturing/production-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_MANUFACTURING_VIEW);
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (id) {
      const detail = await getManufacturingOrderDetail(ctx.organizationId, id);
      return NextResponse.json(detail);
    }
    const items = await listManufacturingOrders(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_MANUFACTURING_ORDERS_CREATE);
    const body = (await request.json()) as unknown;
    const order = await createManufacturingOrder(ctx, body);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: "approve" | "cancel" | "reconcile";
      manufacturingOrderId?: string;
      warehouseId?: string;
    };
    if (body.action === "approve" && body.manufacturingOrderId && body.warehouseId) {
      const ctx = await requireFactoryContext(
        PERMISSION_CODES.FACTORY_MANUFACTURING_ORDERS_APPROVE
      );
      const res = await approveAndReserveManufacturingOrder(
        ctx,
        body.manufacturingOrderId,
        body.warehouseId
      );
      return NextResponse.json(res);
    }
    if (body.action === "cancel" && body.manufacturingOrderId) {
      const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_MANUFACTURING_ORDERS_CANCEL);
      const order = await cancelManufacturingOrder(ctx, body.manufacturingOrderId);
      return NextResponse.json({ order });
    }
    const ctx = await requireFactoryContext(
      PERMISSION_CODES.FACTORY_MANUFACTURING_MATERIALS_CONSUME
    );
    const res = await reconcileOrderMaterials(ctx, body);
    return NextResponse.json(res);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
