import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createStorageLocation,
  createWarehouse,
  listWarehouses,
  updateWarehouse,
} from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_VIEW);
    const data = await listWarehouses(ctx.organizationId);
    return NextResponse.json(data);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_SETTINGS_MANAGE);
    const body = (await request.json()) as { kind?: "location" | "warehouse" };
    if (body.kind === "location") {
      const location = await createStorageLocation(ctx, body);
      return NextResponse.json({ location }, { status: 201 });
    }
    const warehouse = await createWarehouse(ctx, body);
    return NextResponse.json({ warehouse }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_SETTINGS_MANAGE);
    const body = (await request.json()) as unknown;
    const warehouse = await updateWarehouse(ctx, body);
    return NextResponse.json({ warehouse });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
