import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createManufacturerSettlement,
  listManufacturerSettlements,
  updateManufacturerSettlementStatus,
} from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_SETTLEMENTS_VIEW);
    const data = await listManufacturerSettlements(ctx);
    return NextResponse.json(data);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_SETTLEMENTS_CREATE);
    const body = (await request.json()) as unknown;
    const settlement = await createManufacturerSettlement(ctx, body);
    return NextResponse.json({ settlement }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as { settlementId?: string; status?: string };
    const perm =
      body.status === "paid"
        ? PERMISSION_CODES.FINANCE_SETTLEMENTS_PAY
        : PERMISSION_CODES.FINANCE_SETTLEMENTS_APPROVE;
    const ctx = await requireFactoryContext(perm);
    const settlement = await updateManufacturerSettlementStatus(ctx, body.settlementId ?? "", body);
    return NextResponse.json({ settlement });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
