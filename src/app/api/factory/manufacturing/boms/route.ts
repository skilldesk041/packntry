import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { createBom, listBoms } from "@/modules/manufacturing/production-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_MANUFACTURING_VIEW);
    const items = await listBoms(ctx.organizationId);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_MANUFACTURING_BOM_MANAGE);
    const body = (await request.json()) as unknown;
    const bom = await createBom(ctx, body);
    return NextResponse.json({ bom }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
