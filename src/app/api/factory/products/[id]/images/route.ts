import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { products, publicProducts } from "@/server/db/schema";
import { NotFoundError, toSafeErrorResponse, ValidationError } from "@/server/errors";

function slugifyProduct(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 110);
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

const imageListSchema = z.object({
  images: z
    .array(
      z.object({
        url: z
          .string()
          .trim()
          .min(1, "Image URL is required.")
          .max(1000, "Image URL is too long.")
          .refine(
            isSafeImageUrl,
            "Only valid http://, https://, or relative / image URLs are allowed."
          ),
        alt: z.string().trim().max(200).optional(),
      })
    )
    .max(10, "Maximum 10 product images allowed."),
});

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_READ);
    const { id } = await context.params;
    const db = getDb();

    const [product] = await db
      .select({ id: products.id, name: products.name, productCode: products.productCode })
      .from(products)
      .where(and(eq(products.id, id), eq(products.organizationId, ctx.organizationId)))
      .limit(1);

    if (!product) throw new NotFoundError("Product not found.");

    const slug = slugifyProduct(`${product.name}-${product.productCode}`);
    const [pub] = await db
      .select({
        id: publicProducts.id,
        images: publicProducts.images,
        status: publicProducts.status,
      })
      .from(publicProducts)
      .where(eq(publicProducts.slug, slug))
      .limit(1);

    return NextResponse.json(
      {
        ok: true,
        slug,
        published: Boolean(pub),
        status: pub?.status ?? null,
        images: pub?.images ?? [],
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_UPDATE);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = imageListSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid product image list.");
    }

    const db = getDb();
    const [product] = await db
      .select({ id: products.id, name: products.name, productCode: products.productCode })
      .from(products)
      .where(and(eq(products.id, id), eq(products.organizationId, ctx.organizationId)))
      .limit(1);

    if (!product) throw new NotFoundError("Product not found.");

    const slug = slugifyProduct(`${product.name}-${product.productCode}`);
    const [pub] = await db
      .select({ id: publicProducts.id })
      .from(publicProducts)
      .where(eq(publicProducts.slug, slug))
      .limit(1);

    if (!pub) {
      throw new ValidationError(
        "Publish this product to the website first before managing its public gallery images."
      );
    }

    const normalizedImages = parsed.data.images.map((img) => ({
      url: img.url.trim(),
      alt: img.alt?.trim() || product.name,
    }));

    await db
      .update(publicProducts)
      .set({ images: normalizedImages, updatedAt: new Date() })
      .where(eq(publicProducts.id, pub.id));

    await recordSecurityEvent({
      eventType: "factory.product.images_updated",
      actorUserId: ctx.user.userId,
      organizationId: ctx.organizationId,
      targetId: product.id,
      outcome: "success",
      metadata: { imageCount: normalizedImages.length, slug },
    });

    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${slug}`);
    revalidatePath(`/factory/products/${product.id}`);

    return NextResponse.json(
      { ok: true, slug, images: normalizedImages },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
