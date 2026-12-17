import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { addCommunication } from "@/modules/manufacturing/crm-service";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CRM_FOLLOWUPS_MANAGE);
    const body = (await request.json()) as unknown;
    const communication = await addCommunication(ctx, body);
    return NextResponse.json({ communication }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
