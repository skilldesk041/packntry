import { NextResponse } from "next/server";
import { z } from "zod";
import { handleFactoryMutation } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  archiveProduct,
  createProductWithDefaultVariant,
  searchProductsForSelector,
} from "@/modules/manufacturing/product-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { toSafeErrorResponse } from "@/server/errors";
import { productCreateSchema } from "@/validations/product";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_READ);
    const url = new URL(request.url);
    const q = url.searchParams.get("q") ?? undefined;
    const cap = url.searchParams.get("capability") as
      "purchasable" | "sellable" | "manufacturable" | null;

    const items = await searchProductsForSelector(ctx.organizationId, {
      query: q,
      capability: cap ?? undefined,
    });

    return NextResponse.json({ items }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, { status: safe.statusCode });
  }
}

const productActionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("create"), payload: productCreateSchema }),
  z.object({ kind: z.literal("archive"), payload: z.object({ productId: z.string().uuid() }) }),
]);

export async function POST(request: Request) {
  return handleFactoryMutation(request, productActionSchema, async (data) => {
    if (data.kind === "create") return createProductWithDefaultVariant(data.payload);
    await archiveProduct(data.payload.productId);
  });
}
