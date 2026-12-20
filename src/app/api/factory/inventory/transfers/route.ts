import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createStockTransfer,
  listTransfers,
  transitionStockTransfer,
} from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_VIEW);
    const items = await listTransfers(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_TRANSFERS_CREATE);
    const body = (await request.json()) as unknown;
    const transfer = await createStockTransfer(ctx, body);
    return NextResponse.json({ transfer }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as { action?: string };
    const perm =
      body.action === "approve"
        ? PERMISSION_CODES.FACTORY_INVENTORY_TRANSFERS_APPROVE
        : body.action === "dispatch"
          ? PERMISSION_CODES.FACTORY_INVENTORY_TRANSFERS_DISPATCH
          : body.action === "receive"
            ? PERMISSION_CODES.FACTORY_INVENTORY_TRANSFERS_RECEIVE
            : PERMISSION_CODES.FACTORY_INVENTORY_TRANSFERS_CREATE;
    const ctx = await requireFactoryContext(perm);
    const transfer = await transitionStockTransfer(ctx, body);
    return NextResponse.json({ transfer });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
