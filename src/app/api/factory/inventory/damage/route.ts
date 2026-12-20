import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  listDamageAndAlerts,
  recordDamageOrQuarantine,
  writeOffDamagedStock,
} from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_VIEW);
    const data = await listDamageAndAlerts(ctx.organizationId);
    return NextResponse.json(data);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_DAMAGE_RECORD);
    const body = (await request.json()) as unknown;
    const record = await recordDamageOrQuarantine(ctx, body);
    return NextResponse.json({ record }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_WRITEOFF_APPROVE);
    const body = (await request.json()) as unknown;
    const record = await writeOffDamagedStock(ctx, body);
    return NextResponse.json({ record });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
