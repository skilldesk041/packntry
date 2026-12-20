import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { createInboundReceipt } from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_RECEIVING_CREATE);
    const body = (await request.json()) as unknown;
    const receipt = await createInboundReceipt(ctx, body);
    return NextResponse.json({ receipt }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
