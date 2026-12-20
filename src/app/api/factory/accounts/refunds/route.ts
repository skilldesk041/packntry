import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { createRefundRequest, listRefunds } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_VIEW);
    const items = await listRefunds(ctx);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { autoApproveAndProcess?: boolean };
    const perm = body.autoApproveAndProcess
      ? PERMISSION_CODES.FINANCE_REFUNDS_APPROVE
      : PERMISSION_CODES.FINANCE_REFUNDS_CREATE;
    const ctx = await requireFactoryContext(perm);
    const refund = await createRefundRequest(ctx, body);
    return NextResponse.json({ refund }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
