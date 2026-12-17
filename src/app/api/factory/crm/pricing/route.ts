import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { createCustomerPricingAgreement } from "@/modules/manufacturing/crm-service";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CRM_PRICING_MANAGE);
    const body = (await request.json()) as unknown;
    const agreement = await createCustomerPricingAgreement(ctx, body);
    return NextResponse.json({ agreement }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
