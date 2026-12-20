import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { createCommissionRule, listCommissions } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_VIEW);
    const data = await listCommissions(ctx);
    return NextResponse.json(data);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_COMMISSIONS_MANAGE);
    const body = (await request.json()) as unknown;
    const rule = await createCommissionRule(ctx, body);
    return NextResponse.json({ rule }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
