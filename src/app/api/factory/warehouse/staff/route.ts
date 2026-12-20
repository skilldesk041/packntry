import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { assignWarehouseStaff } from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_MANAGE);
    const body = (await request.json()) as unknown;
    const assignment = await assignWarehouseStaff(ctx, body);
    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
