import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createFinancialPeriod,
  listFinancialPeriods,
  toggleFinancialPeriodStatus,
} from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_VIEW);
    const items = await listFinancialPeriods(ctx);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_PERIODS_MANAGE);
    const body = (await request.json()) as unknown;
    const period = await createFinancialPeriod(ctx, body);
    return NextResponse.json({ period }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_PERIODS_CLOSE);
    const body = (await request.json()) as { periodId?: string; action?: string; notes?: string };
    const period = await toggleFinancialPeriodStatus(ctx, body.periodId ?? "", body);
    return NextResponse.json({ period });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
