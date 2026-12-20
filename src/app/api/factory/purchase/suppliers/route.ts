import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createSupplier,
  listSuppliers,
  updateSupplier,
} from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_SUPPLIERS_READ);
    const url = new URL(request.url);
    const items = await listSuppliers(ctx.organizationId, {
      search: url.searchParams.get("search") || url.searchParams.get("q") || undefined,
      status: url.searchParams.get("status") || undefined,
      category: url.searchParams.get("category") || undefined,
    });
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_SUPPLIERS_CREATE);
    const body = (await request.json()) as unknown;
    const supplier = await createSupplier(ctx, body);
    return NextResponse.json({ supplier }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as { status?: string };
    const requiredPermission =
      body.status === "approved" || body.status === "active"
        ? PERMISSION_CODES.FACTORY_PURCHASE_SUPPLIERS_APPROVE
        : PERMISSION_CODES.FACTORY_PURCHASE_SUPPLIERS_UPDATE;
    const ctx = await requireFactoryContext(requiredPermission);
    const supplier = await updateSupplier(ctx, body);
    return NextResponse.json({ supplier });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
