import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  listPendingGrnsForInventory,
  postGrnToInventory,
} from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_VIEW);
    const items = await listPendingGrnsForInventory(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_RECEIPTS_CREATE);
    const body = (await request.json()) as unknown;
    const result = await postGrnToInventory(ctx, body);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
