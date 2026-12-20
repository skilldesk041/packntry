import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  createRequisition,
  listRequisitions,
  updateRequisitionStatus,
} from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_REQUISITIONS_READ);
    const items = await listRequisitions(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_REQUISITIONS_CREATE);
    const body = (await request.json()) as unknown;
    const requisition = await createRequisition(ctx, body);
    return NextResponse.json({ requisition }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as { status?: string };
    const perm =
      body.status === "approved" || body.status === "rejected"
        ? PERMISSION_CODES.FACTORY_PURCHASE_REQUISITIONS_APPROVE
        : PERMISSION_CODES.FACTORY_PURCHASE_REQUISITIONS_CREATE;
    const ctx = await requireFactoryContext(perm);
    const requisition = await updateRequisitionStatus(ctx, body);
    return NextResponse.json({ requisition });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
