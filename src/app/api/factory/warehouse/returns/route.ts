import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createReturnReceipt,
  inspectReturnReceipt,
} from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_RETURNS_RECEIVE);
    const body = (await request.json()) as unknown;
    const receipt = await createReturnReceipt(ctx, body);
    return NextResponse.json({ receipt }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_RETURNS_INSPECT);
    const body = (await request.json()) as unknown;
    const inspection = await inspectReturnReceipt(ctx, body);
    return NextResponse.json({ inspection });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
