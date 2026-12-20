import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { verifyFulfillmentOrder } from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_VERIFICATION_APPROVE);
    const body = (await request.json()) as unknown;
    const order = await verifyFulfillmentOrder(ctx, body);
    return NextResponse.json({ order });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
