import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { recordManufacturingWastage } from "@/modules/manufacturing/production-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_MANUFACTURING_WASTAGE_RECORD);
    const body = (await request.json()) as unknown;
    const wastage = await recordManufacturingWastage(ctx, body);
    return NextResponse.json({ wastage }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
