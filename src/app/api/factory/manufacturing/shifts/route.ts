import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { createShift, listShifts } from "@/modules/manufacturing/production-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_MANUFACTURING_VIEW);
    const items = await listShifts(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_MANUFACTURING_SHIFTS_MANAGE);
    const body = (await request.json()) as unknown;
    const shift = await createShift(ctx, body);
    return NextResponse.json({ shift }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
