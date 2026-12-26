import { NextResponse } from "next/server";
import { z } from "zod";
import { handleFactoryMutation } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  archiveProduct,
  createProductWithDefaultVariant,
  ensureDefaultMeasurementUnits,
  publishProductToWebsite,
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

const createWithPublishSchema = productCreateSchema.extend({
  publishToWebsite: z.boolean().optional(),
  imageUrl: z
    .string()
    .trim()
    .url("Image URL must be a valid https:// or http:// URL.")
    .optional()
    .or(z.literal("")),
  shortDescription: z.string().trim().max(240).optional(),
});

const productActionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("create"), payload: createWithPublishSchema }),
  z.object({
    kind: z.literal("publish_public"),
    payload: z.object({
      productId: z.string().uuid(),
      imageUrl: z
        .string()
        .trim()
        .url("Image URL must be a valid https:// or http:// URL.")
        .optional()
        .or(z.literal("")),
      shortDescription: z.string().trim().max(240).optional(),
    }),
  }),
  z.object({ kind: z.literal("ensure_units"), payload: z.object({}).default({}) }),
  z.object({ kind: z.literal("archive"), payload: z.object({ productId: z.string().uuid() }) }),
]);

export async function POST(request: Request) {
  return handleFactoryMutation(request, productActionSchema, async (data) => {
    if (data.kind === "create") {
      const { publishToWebsite, imageUrl, shortDescription, ...createPayload } = data.payload;
      const created = await createProductWithDefaultVariant({
        ...createPayload,
        publicCatalogueEligible: publishToWebsite ? true : createPayload.publicCatalogueEligible,
        status: publishToWebsite ? "active" : createPayload.status,
      });

      let published: { publicProductId: string; slug: string } | null = null;
      if (publishToWebsite) {
        published = await publishProductToWebsite({
          productId: created.productId,
          imageUrl: imageUrl || undefined,
          shortDescription: shortDescription || undefined,
        });
      }

      return { ...created, published };
    }

    if (data.kind === "publish_public") {
      return publishProductToWebsite({
        productId: data.payload.productId,
        imageUrl: data.payload.imageUrl || undefined,
        shortDescription: data.payload.shortDescription || undefined,
      });
    }

    if (data.kind === "ensure_units") {
      const units = await ensureDefaultMeasurementUnits();
      return { units };
    }

    await archiveProduct(data.payload.productId);
  });
}
