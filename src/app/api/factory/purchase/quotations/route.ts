import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createQuotation,
  listQuotations,
  selectQuotation,
} from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_READ);
    const items = await listQuotations(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_QUOTATIONS_MANAGE);
    const body = (await request.json()) as unknown;
    const quotation = await createQuotation(ctx, body);
    return NextResponse.json({ quotation }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_QUOTATIONS_SELECT);
    const body = (await request.json()) as unknown;
    const quotation = await selectQuotation(ctx, body);
    return NextResponse.json({ quotation });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
