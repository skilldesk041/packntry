import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { addCustomerContact } from "@/modules/manufacturing/crm-service";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CUSTOMERS_UPDATE);
    const body = (await request.json()) as unknown;
    const contact = await addCustomerContact(ctx, body);
    return NextResponse.json({ contact }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
