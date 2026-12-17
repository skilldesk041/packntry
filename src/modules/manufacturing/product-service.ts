import "server-only";
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getServerEnv } from "@/config/env";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { sanitizeCsvCell } from "@/modules/manufacturing/product-math";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import {
  factoryProfiles,
  measurementUnits,
  productAttributes,
  productCategories,
  productPackaging,
  productPriceHistory,
  productVariants,
  products,
  taxMasters,
} from "@/server/db/schema";
import { withTransaction, type DatabaseTransaction } from "@/server/db/transaction";
import { NotFoundError, ValidationError } from "@/server/errors";
import {
  wouldCreateCategoryCycle,
  type measurementUnitMutationSchema,
  type productAttributeMutationSchema,
  type productCategoryMutationSchema,
  type productCreateSchema,
  type productImportRowSchema,
  type productPackagingMutationSchema,
  type taxMasterMutationSchema,
  type variantPricingUpdateSchema,
} from "@/validations/product";
import type { z } from "zod";

function hasDb(): boolean {
  try {
    return Boolean(getServerEnv().DATABASE_URL);
  } catch {
    return false;
  }
}

export async function generateNextSku(
  tx: DatabaseTransaction,
  organizationId: string
): Promise<string> {
  const res = await tx.execute(sql`
    SELECT id, next_sku_seq
    FROM manufacturing.factory_profiles
    WHERE organization_id = ${organizationId}
    FOR UPDATE
  `);
  const row = res.rows[0] as { id: string; next_sku_seq: number } | undefined;
  if (!row) {
    throw new ValidationError("Factory profile must be provisioned before generating SKUs.");
  }

  const sku = `SKU-${String(row.next_sku_seq).padStart(6, "0")}`;
  await tx
    .update(factoryProfiles)
    .set({ nextSkuSeq: row.next_sku_seq + 1 })
    .where(eq(factoryProfiles.id, row.id));
  return sku;
}

export async function listProducts(
  organizationId: string,
  params?: {
    search?: string;
    productType?: string;
    status?: string;
    page?: number;
    pageSize?: number;
    includeCosts?: boolean;
  }
) {
  if (!hasDb()) return { items: [], hasNextPage: false };
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params?.pageSize ?? 25));
  const db = getDb();

  const conditions = [eq(products.organizationId, organizationId)];
  if (params?.status) {
    conditions.push(
      eq(
        products.status,
        params.status as "draft" | "active" | "inactive" | "discontinued" | "archived"
      )
    );
  }
  if (params?.productType) {
    conditions.push(
      eq(
        products.productType,
        params.productType as
          | "raw_material"
          | "semi_finished"
          | "finished_good"
          | "packaging_material"
          | "consumable"
          | "spare_part"
          | "trading_good"
          | "service"
      )
    );
  }
  if (params?.search) {
    const p = `%${params.search}%`;
    const cond = or(
      ilike(products.name, p),
      ilike(products.productCode, p),
      ilike(productVariants.sku, p),
      eq(productVariants.barcode, params.search.trim())
    );
    if (cond) conditions.push(cond);
  }

  const rows = await db
    .select({
      id: products.id,
      productCode: products.productCode,
      name: products.name,
      productType: products.productType,
      status: products.status,
      sku: productVariants.sku,
      barcode: productVariants.barcode,
      retailPrice: productVariants.retailPrice,
      referencePurchaseCost: productVariants.referencePurchaseCost,
      unitCode: measurementUnits.code,
    })
    .from(products)
    .innerJoin(productVariants, eq(productVariants.productId, products.id))
    .innerJoin(measurementUnits, eq(products.baseUnitId, measurementUnits.id))
    .where(and(...conditions))
    .orderBy(desc(products.updatedAt))
    .limit(pageSize + 1)
    .offset((page - 1) * pageSize);

  const items = rows.slice(0, pageSize).map((row) => ({
    ...row,
    // Field-level confidential cost protection
    referencePurchaseCost: params?.includeCosts ? row.referencePurchaseCost : null,
  }));

  return { items, hasNextPage: rows.length > pageSize };
}

export async function searchProductsForSelector(
  organizationId: string,
  params: {
    query?: string;
    capability?: "purchasable" | "sellable" | "manufacturable";
  }
) {
  if (!hasDb()) return [];
  const db = getDb();
  const conditions = [eq(products.organizationId, organizationId), eq(products.status, "active")];

  if (params.capability === "purchasable") conditions.push(eq(products.purchasable, true));
  if (params.capability === "sellable") conditions.push(eq(products.sellable, true));
  if (params.capability === "manufacturable") conditions.push(eq(products.manufacturable, true));

  if (params.query?.trim()) {
    const q = params.query.trim();
    const cond = or(
      ilike(products.name, `%${q}%`),
      ilike(productVariants.sku, `%${q}%`),
      eq(productVariants.barcode, q)
    );
    if (cond) conditions.push(cond);
  }

  return db
    .select({
      productId: products.id,
      variantId: productVariants.id,
      name: products.name,
      sku: productVariants.sku,
      barcode: productVariants.barcode,
      productType: products.productType,
      baseUnitCode: measurementUnits.code,
    })
    .from(products)
    .innerJoin(productVariants, eq(productVariants.productId, products.id))
    .innerJoin(measurementUnits, eq(products.baseUnitId, measurementUnits.id))
    .where(and(...conditions))
    .orderBy(asc(products.name))
    .limit(15);
}

export async function getProductDetail(
  organizationId: string,
  productId: string,
  includeCosts: boolean
) {
  if (!hasDb()) return null;
  const db = getDb();
  const [product] = await db
    .select()
    .from(products)
    .where(and(eq(products.organizationId, organizationId), eq(products.id, productId)))
    .limit(1);

  if (!product) return null;

  const [variants, history] = await Promise.all([
    db.select().from(productVariants).where(eq(productVariants.productId, product.id)),
    db
      .select()
      .from(productPriceHistory)
      .where(eq(productPriceHistory.organizationId, organizationId))
      .orderBy(desc(productPriceHistory.createdAt))
      .limit(20),
  ]);

  const sanitizedVariants = variants.map((v) => ({
    ...v,
    referencePurchaseCost: includeCosts ? v.referencePurchaseCost : null,
    referenceManufacturingCost: includeCosts ? v.referenceManufacturingCost : null,
  }));

  return { product, variants: sanitizedVariants, history };
}

export async function createProductWithDefaultVariant(input: z.infer<typeof productCreateSchema>) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_CREATE);
  const db = getDb();

  const created = await withTransaction(
    async (tx) => {
      const [product] = await tx
        .insert(products)
        .values({
          organizationId: ctx.organizationId,
          productCode: input.productCode,
          name: input.name,
          productType: input.productType,
          categoryId: input.categoryId || null,
          baseUnitId: input.baseUnitId,
          taxId: input.taxId || null,
          hsnSacCode: input.hsnSacCode || null,
          brand: input.brand ?? null,
          description: input.description ?? null,
          purchasable: input.purchasable,
          sellable: input.sellable,
          manufacturable: input.manufacturable,
          inventoryTracked: input.productType === "service" ? false : input.inventoryTracked,
          batchTracked: input.batchTracked,
          expiryTracked: input.expiryTracked,
          publicCatalogueEligible: input.publicCatalogueEligible,
          quantityPrecision: input.quantityPrecision,
          status: input.status,
        })
        .returning({ id: products.id });

      const sku =
        input.sku && input.sku !== "" ? input.sku : await generateNextSku(tx, ctx.organizationId);

      const [variant] = await tx
        .insert(productVariants)
        .values({
          organizationId: ctx.organizationId,
          productId: product.id,
          sku,
          barcode: input.barcode || null,
          barcodeSource: input.barcode ? (input.barcodeSource ?? "external") : null,
          variantName: "Default",
          referencePurchaseCost: input.referencePurchaseCost || null,
          referenceManufacturingCost: input.referenceManufacturingCost || null,
          retailPrice: input.retailPrice || null,
          wholesalePrice: input.wholesalePrice || null,
          minSellingPrice: input.minSellingPrice || null,
          taxInclusive: input.taxInclusive,
          status: "active",
        })
        .returning({ id: productVariants.id, sku: productVariants.sku });

      return { productId: product.id, variantId: variant.id, sku: variant.sku };
    },
    { db }
  );

  await recordSecurityEvent({
    eventType: "factory.product.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: created.productId,
    outcome: "success",
  });
  revalidatePath("/factory/products");
  return created;
}

export async function archiveProduct(productId: string) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_ARCHIVE);
  const db = getDb();
  await db
    .update(products)
    .set({ status: "archived" })
    .where(and(eq(products.id, productId), eq(products.organizationId, ctx.organizationId)));

  await recordSecurityEvent({
    eventType: "factory.product.archived",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: productId,
    outcome: "success",
  });
  revalidatePath("/factory/products");
}

export async function listProductCategories(organizationId: string) {
  if (!hasDb()) return [];
  const db = getDb();
  return db
    .select()
    .from(productCategories)
    .where(eq(productCategories.organizationId, organizationId))
    .orderBy(asc(productCategories.displayOrder), asc(productCategories.name));
}

export async function upsertProductCategory(input: z.infer<typeof productCategoryMutationSchema>) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_CATEGORIES_MANAGE);
  const db = getDb();

  if (input.id && input.parentId) {
    const allCats = await db
      .select({ id: productCategories.id, parentId: productCategories.parentId })
      .from(productCategories)
      .where(eq(productCategories.organizationId, ctx.organizationId));
    const parentMap = new Map(allCats.map((c) => [c.id, c.parentId]));
    if (wouldCreateCategoryCycle(input.id, input.parentId, parentMap)) {
      throw new ValidationError("Category parent assignment would create a circular hierarchy.");
    }
  }

  await db
    .insert(productCategories)
    .values({
      organizationId: ctx.organizationId,
      code: input.code,
      name: input.name,
      parentId: input.parentId || null,
      description: input.description ?? null,
      displayOrder: input.displayOrder,
      isPublicEligible: input.isPublicEligible,
      status: input.status,
    })
    .onConflictDoUpdate({
      target: [productCategories.organizationId, productCategories.code],
      set: {
        name: input.name,
        parentId: input.parentId || null,
        description: input.description ?? null,
        displayOrder: input.displayOrder,
        isPublicEligible: input.isPublicEligible,
        status: input.status,
      },
    });
  revalidatePath("/factory/products/categories");
}

export async function listMeasurementUnits(organizationId: string) {
  if (!hasDb()) return [];
  const db = getDb();
  return db
    .select()
    .from(measurementUnits)
    .where(eq(measurementUnits.organizationId, organizationId))
    .orderBy(asc(measurementUnits.dimension), asc(measurementUnits.code));
}

export async function upsertMeasurementUnit(input: z.infer<typeof measurementUnitMutationSchema>) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_UNITS_MANAGE);
  const db = getDb();
  await db
    .insert(measurementUnits)
    .values({
      organizationId: ctx.organizationId,
      code: input.code,
      name: input.name,
      dimension: input.dimension,
      baseUnitCode: input.baseUnitCode ?? null,
      conversionFactorToBase: input.conversionFactorToBase,
      allowFractional: input.allowFractional,
      decimalPlaces: input.decimalPlaces,
    })
    .onConflictDoUpdate({
      target: [measurementUnits.organizationId, measurementUnits.code],
      set: {
        name: input.name,
        conversionFactorToBase: input.conversionFactorToBase,
        allowFractional: input.allowFractional,
        decimalPlaces: input.decimalPlaces,
      },
    });
  revalidatePath("/factory/products/units");
}

export async function listTaxMasters(organizationId: string) {
  if (!hasDb()) return [];
  const db = getDb();
  return db
    .select()
    .from(taxMasters)
    .where(eq(taxMasters.organizationId, organizationId))
    .orderBy(asc(taxMasters.code));
}

export async function upsertTaxMaster(input: z.infer<typeof taxMasterMutationSchema>) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_TAXES_MANAGE);
  const db = getDb();
  await db
    .insert(taxMasters)
    .values({
      organizationId: ctx.organizationId,
      code: input.code,
      name: input.name,
      taxType: input.taxType,
      ratePercent: input.ratePercent,
      hsnSacCode: input.hsnSacCode || null,
      status: input.status,
    })
    .onConflictDoUpdate({
      target: [taxMasters.organizationId, taxMasters.code],
      set: {
        name: input.name,
        taxType: input.taxType,
        ratePercent: input.ratePercent,
        hsnSacCode: input.hsnSacCode || null,
        status: input.status,
      },
    });
  revalidatePath("/factory/products/taxes");
}

export async function listProductAttributes(organizationId: string) {
  if (!hasDb()) return [];
  const db = getDb();
  return db
    .select()
    .from(productAttributes)
    .where(eq(productAttributes.organizationId, organizationId))
    .orderBy(asc(productAttributes.code));
}

export async function upsertProductAttribute(
  input: z.infer<typeof productAttributeMutationSchema>
) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_ATTRIBUTES_MANAGE);
  const db = getDb();
  await db
    .insert(productAttributes)
    .values({
      organizationId: ctx.organizationId,
      code: input.code,
      name: input.name,
      dataType: input.dataType,
      allowedValues: input.allowedValues,
      unitSymbol: input.unitSymbol ?? null,
      isRequired: input.isRequired,
    })
    .onConflictDoUpdate({
      target: [productAttributes.organizationId, productAttributes.code],
      set: {
        name: input.name,
        dataType: input.dataType,
        allowedValues: input.allowedValues,
        unitSymbol: input.unitSymbol ?? null,
        isRequired: input.isRequired,
      },
    });
  revalidatePath("/factory/products/attributes");
}

export async function upsertProductPackaging(
  input: z.infer<typeof productPackagingMutationSchema>
) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_PACKAGING_MANAGE);
  const db = getDb();
  await db
    .insert(productPackaging)
    .values({
      organizationId: ctx.organizationId,
      variantId: input.variantId,
      unitName: input.unitName,
      conversionToBase: input.conversionToBase,
      barcode: input.barcode ?? null,
      purchasable: input.purchasable,
      sellable: input.sellable,
    })
    .onConflictDoUpdate({
      target: [productPackaging.variantId, productPackaging.unitName],
      set: {
        conversionToBase: input.conversionToBase,
        barcode: input.barcode ?? null,
        purchasable: input.purchasable,
        sellable: input.sellable,
      },
    });
  revalidatePath("/factory/products/packaging");
}

export async function updateVariantPricing(input: z.infer<typeof variantPricingUpdateSchema>) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_PRICING_MANAGE);
  const db = getDb();

  await withTransaction(
    async (tx) => {
      const [current] = await tx
        .select()
        .from(productVariants)
        .where(
          and(
            eq(productVariants.id, input.variantId),
            eq(productVariants.organizationId, ctx.organizationId)
          )
        )
        .limit(1);

      if (!current) throw new NotFoundError("Product variant not found.");

      const nextRetail = input.retailPrice || null;
      const nextWholesale = input.wholesalePrice || null;

      await tx
        .update(productVariants)
        .set({
          retailPrice: nextRetail,
          wholesalePrice: nextWholesale,
          minSellingPrice: input.minSellingPrice || null,
          referencePurchaseCost: input.referencePurchaseCost || null,
          referenceManufacturingCost: input.referenceManufacturingCost || null,
          taxInclusive: input.taxInclusive,
        })
        .where(eq(productVariants.id, current.id));

      if (nextRetail && nextRetail !== current.retailPrice) {
        await tx.insert(productPriceHistory).values({
          organizationId: ctx.organizationId,
          variantId: current.id,
          priceType: "retail",
          previousValue: current.retailPrice,
          newValue: nextRetail,
          changedBy: ctx.user.userId,
          reason: input.reason ?? null,
        });
      }
      if (nextWholesale && nextWholesale !== current.wholesalePrice) {
        await tx.insert(productPriceHistory).values({
          organizationId: ctx.organizationId,
          variantId: current.id,
          priceType: "wholesale",
          previousValue: current.wholesalePrice,
          newValue: nextWholesale,
          changedBy: ctx.user.userId,
          reason: input.reason ?? null,
        });
      }
    },
    { db }
  );

  await recordSecurityEvent({
    eventType: "factory.product.pricing_updated",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: input.variantId,
    outcome: "success",
  });
  revalidatePath("/factory/products/pricing");
}

export async function importProductsBatch(rows: Array<z.infer<typeof productImportRowSchema>>) {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_IMPORT);
  const db = getDb();

  if (rows.length === 0 || rows.length > 500) {
    throw new ValidationError("Import batch must contain between 1 and 500 rows.");
  }

  const units = await listMeasurementUnits(ctx.organizationId);
  const unitByCode = new Map(units.map((u) => [u.code, u.id]));

  let insertedCount = 0;
  await withTransaction(
    async (tx) => {
      for (const row of rows) {
        const baseUnitId = unitByCode.get(row.baseUnitCode);
        if (!baseUnitId) {
          throw new ValidationError(`Unknown measurement unit code: ${row.baseUnitCode}`);
        }
        const [prod] = await tx
          .insert(products)
          .values({
            organizationId: ctx.organizationId,
            productCode: row.productCode,
            name: row.name,
            productType: row.productType,
            baseUnitId,
            inventoryTracked: row.productType !== "service",
            status: "draft",
          })
          .returning({ id: products.id });

        await tx.insert(productVariants).values({
          organizationId: ctx.organizationId,
          productId: prod.id,
          sku: row.sku,
          barcode: row.barcode || null,
          variantName: "Default",
          retailPrice: row.retailPrice || null,
          status: "active",
        });
        insertedCount += 1;
      }
    },
    { db }
  );

  await recordSecurityEvent({
    eventType: "factory.product.imported",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { rowCount: insertedCount },
  });

  revalidatePath("/factory/products");
  return { imported: insertedCount };
}

export async function exportProductsCsv() {
  const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PRODUCTS_EXPORT);
  const includeCosts = ctx.permissions.has(PERMISSION_CODES.FACTORY_PRODUCTS_COST_READ);
  const { items } = await listProducts(ctx.organizationId, {
    page: 1,
    pageSize: 50,
    includeCosts,
  });

  const headers = includeCosts
    ? [
        "Product Code",
        "Name",
        "Type",
        "SKU",
        "Barcode",
        "Unit",
        "Retail Price",
        "Ref Cost",
        "Status",
      ]
    : ["Product Code", "Name", "Type", "SKU", "Barcode", "Unit", "Retail Price", "Status"];

  const lines = [headers.join(",")];
  for (const item of items) {
    const baseCols = [
      sanitizeCsvCell(item.productCode),
      sanitizeCsvCell(item.name),
      sanitizeCsvCell(item.productType),
      sanitizeCsvCell(item.sku),
      sanitizeCsvCell(item.barcode),
      sanitizeCsvCell(item.unitCode),
      sanitizeCsvCell(item.retailPrice),
    ];
    if (includeCosts) {
      baseCols.push(sanitizeCsvCell(item.referencePurchaseCost));
    }
    baseCols.push(sanitizeCsvCell(item.status));
    lines.push(baseCols.join(","));
  }

  return lines.join("\n");
}
