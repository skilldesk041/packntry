import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { getQuotationComparison } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_READ);
    const url = new URL(request.url);
    const rfqId = url.searchParams.get("rfqId") || undefined;
    const data = await getQuotationComparison(ctx.organizationId, rfqId);
    return NextResponse.json(data);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
