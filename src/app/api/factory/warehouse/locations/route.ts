import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createHierarchicalLocation,
  listStorageLocations,
} from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_VIEW);
    const warehouseId = new URL(request.url).searchParams.get("warehouseId") ?? undefined;
    const items = await listStorageLocations(ctx.organizationId, warehouseId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_LOCATIONS_MANAGE);
    const body = (await request.json()) as unknown;
    const location = await createHierarchicalLocation(ctx, body);
    return NextResponse.json({ location }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
