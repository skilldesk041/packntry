import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { createPickingTask, executePickingLine } from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_PICKING_ASSIGN);
    const body = (await request.json()) as unknown;
    const task = await createPickingTask(ctx, body);
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_PICKING_EXECUTE);
    const body = (await request.json()) as unknown;
    const line = await executePickingLine(ctx, body);
    return NextResponse.json({ line });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
