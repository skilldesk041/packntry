import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { packFulfillmentOrder } from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_PACKING_EXECUTE);
    const body = (await request.json()) as unknown;
    const pkg = await packFulfillmentOrder(ctx, body);
    return NextResponse.json({ pkg }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
