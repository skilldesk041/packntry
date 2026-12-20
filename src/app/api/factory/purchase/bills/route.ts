import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createSupplierInvoice,
  listDiscrepancies,
  listSupplierInvoices,
  resolveDiscrepancy,
} from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_BILLS_READ);
    const [invoices, discrepancies] = await Promise.all([
      listSupplierInvoices(ctx.organizationId),
      listDiscrepancies(ctx.organizationId),
    ]);
    return NextResponse.json({ invoices, discrepancies });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_BILLS_MANAGE);
    const body = (await request.json()) as unknown;
    const invoice = await createSupplierInvoice(ctx, body);
    return NextResponse.json({ invoice }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_BILLS_MANAGE);
    const body = (await request.json()) as unknown;
    const discrepancy = await resolveDiscrepancy(ctx, body);
    return NextResponse.json({ discrepancy });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
