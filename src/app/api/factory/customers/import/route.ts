import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { importCustomersBatch } from "@/modules/manufacturing/crm-service";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CUSTOMERS_IMPORT);
    const body = (await request.json()) as unknown;
    const result = await importCustomersBatch(ctx, body);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
