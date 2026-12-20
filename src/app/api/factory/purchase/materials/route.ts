import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  linkSupplierMaterial,
  listProcurementMaterials,
} from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_READ);
    const data = await listProcurementMaterials(ctx.organizationId);
    return NextResponse.json(data);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PURCHASE_MATERIALS_MANAGE);
    const body = (await request.json()) as unknown;
    const link = await linkSupplierMaterial(ctx, body);
    return NextResponse.json({ link }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
