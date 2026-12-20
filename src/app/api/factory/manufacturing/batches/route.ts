import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createProductionBatch,
  receiveFinishedGoods,
} from "@/modules/manufacturing/production-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_MANUFACTURING_BATCHES_MANAGE);
    const body = (await request.json()) as unknown;
    const batch = await createProductionBatch(ctx, body);
    return NextResponse.json({ batch }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_MANUFACTURING_FG_RECEIVE);
    const body = (await request.json()) as unknown;
    const receipt = await receiveFinishedGoods(ctx, body);
    return NextResponse.json({ receipt });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
