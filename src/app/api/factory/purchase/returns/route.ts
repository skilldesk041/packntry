import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createPurchaseReturn,
  listPurchaseReturns,
} from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_READ);
    const items = await listPurchaseReturns(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_RETURNS_MANAGE);
    const body = (await request.json()) as unknown;
    const purchaseReturn = await createPurchaseReturn(ctx, body);
    return NextResponse.json({ purchaseReturn }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
