import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { createRfq, listRfqs } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_READ);
    const items = await listRfqs(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_RFQ_MANAGE);
    const body = (await request.json()) as unknown;
    const rfq = await createRfq(ctx, body);
    return NextResponse.json({ rfq }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
