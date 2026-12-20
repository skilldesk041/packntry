import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  collectCustomerReceivable,
  listReceivablesAndPayables,
  performInternalBankTransfer,
  settleSupplierPayable,
} from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_VIEW);
    const data = await listReceivablesAndPayables(ctx);
    return NextResponse.json(data);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    if ("payableId" in body) {
      const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_PAYABLES_MANAGE);
      const payable = await settleSupplierPayable(ctx, body);
      return NextResponse.json({ payable });
    }
    if ("receivableId" in body) {
      const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_RECEIVABLES_MANAGE);
      const receivable = await collectCustomerReceivable(ctx, body);
      return NextResponse.json({ receivable });
    }
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_TRANSFERS_MANAGE);
    const entry = await performInternalBankTransfer(ctx, body);
    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
