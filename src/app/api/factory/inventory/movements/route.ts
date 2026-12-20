import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  listStockLedger,
  postStockMovement,
  releaseReservation,
  reserveStock,
  reverseMovement,
} from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_MOVEMENTS_VIEW);
    const url = new URL(request.url);
    const items = await listStockLedger(ctx.organizationId, {
      movementType: url.searchParams.get("movementType") || undefined,
      warehouseId: url.searchParams.get("warehouseId") || undefined,
    });
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { action?: string; movementType?: string };
    if (body.action === "reserve") {
      const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_ISSUES_CREATE);
      const reservation = await reserveStock(ctx, body);
      return NextResponse.json({ reservation }, { status: 201 });
    }
    if (body.action === "release") {
      const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_ISSUES_CREATE);
      const reservation = await releaseReservation(ctx, body);
      return NextResponse.json({ reservation });
    }
    const perm =
      body.movementType === "stock_outward" || body.movementType === "purchase_return"
        ? PERMISSION_CODES.FACTORY_INVENTORY_ISSUES_CREATE
        : PERMISSION_CODES.FACTORY_INVENTORY_RECEIPTS_CREATE;
    const ctx = await requireFactoryContext(perm);
    const movement = await postStockMovement(ctx, body);
    return NextResponse.json({ movement }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_ADJUSTMENTS_APPROVE);
    const body = (await request.json()) as unknown;
    const reversal = await reverseMovement(ctx, body);
    return NextResponse.json({ reversal });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
