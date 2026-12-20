import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  listOpeningBatches,
  postOpeningFinanceMigration,
  postOpeningInventoryMigration,
} from "@/modules/manufacturing/onboarding-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_DASHBOARD_READ);
    const data = await listOpeningBatches(ctx);
    return NextResponse.json(data);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { batchType?: string };
    if (body.batchType === "opening_finance") {
      const ctx = await requireFactoryContext(PERMISSION_CODES.FINANCE_JOURNALS_POST);
      const result = await postOpeningFinanceMigration(ctx, body);
      return NextResponse.json(result, { status: 201 });
    }
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_ADJUSTMENTS_CREATE);
    const batch = await postOpeningInventoryMigration(ctx, body);
    return NextResponse.json({ batch }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
