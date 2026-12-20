import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createInventoryItem,
  getInventoryItemDetail,
  listInventoryItems,
} from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_VIEW);
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (id) {
      const detail = await getInventoryItemDetail(ctx.organizationId, id);
      return NextResponse.json(detail);
    }
    const items = await listInventoryItems(ctx.organizationId, {
      search: url.searchParams.get("search") || undefined,
      productType: url.searchParams.get("type") || undefined,
    });
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_CREATE);
    const body = (await request.json()) as unknown;
    const item = await createInventoryItem(ctx, body);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
