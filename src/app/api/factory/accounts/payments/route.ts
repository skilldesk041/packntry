import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  listPaymentsAndSettlements,
  recordGatewaySettlement,
  recordPaymentTransaction,
} from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_PAYMENTS_VIEW);
    const data = await listPaymentsAndSettlements(ctx);
    return NextResponse.json(data);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_PAYMENTS_RECONCILE);
    const body = (await request.json()) as Record<string, unknown>;
    if ("gatewaySettlementId" in body) {
      const settlement = await recordGatewaySettlement(ctx, body);
      return NextResponse.json({ settlement }, { status: 201 });
    }
    const transaction = await recordPaymentTransaction(ctx, body);
    return NextResponse.json({ transaction }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
