import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  completeRework,
  createQualityInspection,
} from "@/modules/manufacturing/production-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_MANUFACTURING_QUALITY_APPROVE);
    const body = (await request.json()) as unknown;
    const inspection = await createQualityInspection(ctx, body);
    return NextResponse.json({ inspection }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_MANUFACTURING_REWORK_MANAGE);
    const body = (await request.json()) as unknown;
    const rework = await completeRework(ctx, body);
    return NextResponse.json({ rework });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
