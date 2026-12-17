import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { decideCreditRequest, requestCustomerCredit } from "@/modules/manufacturing/crm-service";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CRM_CREDIT_MANAGE);
    const body = (await request.json()) as unknown;
    const creditRequest = await requestCustomerCredit(ctx, body);
    return NextResponse.json({ creditRequest }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CRM_CREDIT_APPROVE);
    const body = (await request.json()) as unknown;
    const creditRequest = await decideCreditRequest(ctx, body);
    return NextResponse.json({ creditRequest });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
