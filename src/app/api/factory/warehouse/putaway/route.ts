import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { completePutawayTask } from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_PUTAWAY_EXECUTE);
    const body = (await request.json()) as unknown;
    const task = await completePutawayTask(ctx, body);
    return NextResponse.json({ task });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
