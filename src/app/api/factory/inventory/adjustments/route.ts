import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createStockAdjustment,
  createStockCountSession,
  decideStockAdjustment,
  listAdjustmentsAndCounts,
} from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_VIEW);
    const data = await listAdjustmentsAndCounts(ctx.organizationId);
    return NextResponse.json(data);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { kind?: "count" | "adjustment" };
    if (body.kind === "count") {
      const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_COUNT_MANAGE);
      const countSession = await createStockCountSession(ctx, body);
      return NextResponse.json({ countSession }, { status: 201 });
    }
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_ADJUSTMENTS_CREATE);
    const adjustment = await createStockAdjustment(ctx, body);
    return NextResponse.json({ adjustment }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_ADJUSTMENTS_APPROVE);
    const body = (await request.json()) as unknown;
    const adjustment = await decideStockAdjustment(ctx, body);
    return NextResponse.json({ adjustment });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
