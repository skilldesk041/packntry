import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createFinancialAccount,
  listFinancialAccounts,
} from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_VIEW);
    const items = await listFinancialAccounts(ctx);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_ACCOUNTS_MANAGE);
    const body = (await request.json()) as unknown;
    const account = await createFinancialAccount(ctx, body);
    return NextResponse.json({ account }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
