import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { handoverFulfillmentDispatch } from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_DISPATCH_HANDOVER);
    const body = (await request.json()) as unknown;
    const handover = await handoverFulfillmentDispatch(ctx, body);
    return NextResponse.json({ handover }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
