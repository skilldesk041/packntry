import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { createGoodsReceipt, listGoodsReceipts } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_RECEIPTS_READ);
    const items = await listGoodsReceipts(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_RECEIPTS_CREATE);
    const body = (await request.json()) as unknown;
    const receipt = await createGoodsReceipt(ctx, body);
    return NextResponse.json({ receipt }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
