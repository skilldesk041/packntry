import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createDeliveryPartner,
  listDeliveryPartners,
} from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.LOGISTICS_VIEW);
    const items = await listDeliveryPartners(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.LOGISTICS_PARTNERS_MANAGE);
    const body = (await request.json()) as unknown;
    const partner = await createDeliveryPartner(ctx, body);
    return NextResponse.json({ partner }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
