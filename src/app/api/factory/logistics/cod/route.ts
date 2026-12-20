import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { reconcileCodCollection } from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.LOGISTICS_COD_RECONCILE);
    const body = (await request.json()) as unknown;
    const reconciliation = await reconcileCodCollection(ctx, body);
    return NextResponse.json({ reconciliation }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
