import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { initiateRtoShipment } from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.LOGISTICS_RTO_CREATE);
    const body = (await request.json()) as unknown;
    const rto = await initiateRtoShipment(ctx, body);
    return NextResponse.json({ rto }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
