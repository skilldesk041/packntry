import "server-only";
import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  measurementUnits,
  productCategories,
  products,
  productVariants,
  publicProducts,
  taxMasters,
} from "@/server/db/schema";

export interface CatalogProductItem {
  id: string;
  productCode: string;
  name: string;
  productType: string;
  status: string;
  categoryId: string | null;
  categoryName: string;
  unitCode: string;
  sku: string;
  barcode: string | null;
  brand: string | null;
  hsnSacCode: string | null;
  taxRatePercent: string | null;
  retailPrice: string | null;
  wholesalePrice: string | null;
  referencePurchaseCost: string | null;
  reorderLevel: string | null;
  marketplaceStatus: string | null;
  publicSlug: string | null;
  imageUrl: string | null;
  updatedAt: string;
}

export interface ProductsCatalogData {
  items: CatalogProductItem[];
  totalCount: number;
  hasNextPage: boolean;
  page: number;
  pageSize: number;
  includeCosts: boolean;
  stats: {
    totalProducts: number;
    activeProducts: number;
    draftProducts: number;
    publishedProducts: number;
    totalCategories: number;
    totalVariants: number;
  };
  categories: Array<{ id: string; name: string }>;
  categoryBreakdown: Array<{ name: string; count: number; pct: number }>;
}

/**
 * Loads real, tenant-scoped Products & Catalog dashboard data from PostgreSQL.
 * Strictly gates `referencePurchaseCost` behind `includeCosts` permission.
 */
export async function getProductsCatalogData(
  organizationId: string,
  params?: {
    search?: string;
    categoryId?: string;
    productType?: string;
    status?: string;
    marketplace?: string;
    sort?: string;
    page?: number;
    pageSize?: number;
    includeCosts?: boolean;
  }
): Promise<ProductsCatalogData> {
  const db = getDb();
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params?.pageSize ?? 15));
  const offset = (page - 1) * pageSize;
  const includeCosts = Boolean(params?.includeCosts);

  const conditions = [eq(products.organizationId, organizationId)];
  if (
    params?.status &&
    ["draft", "active", "inactive", "discontinued", "archived"].includes(params.status)
  ) {
    conditions.push(
      eq(
        products.status,
        params.status as "draft" | "active" | "inactive" | "discontinued" | "archived"
      )
    );
  }
  if (params?.categoryId) {
    conditions.push(eq(products.categoryId, params.categoryId));
  }
  if (
    params?.productType &&
    [
      "raw_material",
      "semi_finished",
      "finished_good",
      "packaging_material",
      "consumable",
      "spare_part",
      "trading_good",
      "service",
    ].includes(params.productType)
  ) {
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
  if (params?.marketplace === "published") {
    conditions.push(eq(publicProducts.status, "published"));
  } else if (params?.marketplace === "unpublished") {
    conditions.push(
      sql`(${publicProducts.status} IS NULL OR ${publicProducts.status} <> 'published')`
    );
  }
  if (params?.search) {
    const pattern = `%${params.search.trim()}%`;
    const cond = or(
      ilike(products.name, pattern),
      ilike(products.productCode, pattern),
      ilike(productVariants.sku, pattern),
      ilike(productVariants.barcode, pattern),
      ilike(products.brand, pattern),
      ilike(products.hsnSacCode, pattern)
    );
    if (cond) conditions.push(cond);
  }

  const orderByClause = (() => {
    switch (params?.sort) {
      case "name_asc":
        return asc(products.name);
      case "name_desc":
        return desc(products.name);
      case "price_asc":
        return asc(productVariants.retailPrice);
      case "price_desc":
        return desc(productVariants.retailPrice);
      case "newest":
      default:
        return desc(products.updatedAt);
    }
  })();

  const whereClause = and(...conditions);

  const [rows, countRows, prodStatsRows, catRows, variantCountRows, catBreakdownRows] =
    await Promise.all([
      db
        .select({
          id: products.id,
          productCode: products.productCode,
          name: products.name,
          productType: products.productType,
          status: products.status,
          categoryId: products.categoryId,
          categoryName: productCategories.name,
          unitCode: measurementUnits.code,
          sku: productVariants.sku,
          barcode: productVariants.barcode,
          brand: products.brand,
          hsnSacCode: products.hsnSacCode,
          taxRatePercent: taxMasters.ratePercent,
          retailPrice: productVariants.retailPrice,
          wholesalePrice: productVariants.wholesalePrice,
          referencePurchaseCost: productVariants.referencePurchaseCost,
          reorderLevel: products.reorderLevel,
          marketplaceStatus: publicProducts.status,
          publicSlug: publicProducts.slug,
          publicImages: publicProducts.images,
          updatedAt: products.updatedAt,
        })
        .from(products)
        .innerJoin(productVariants, eq(productVariants.productId, products.id))
        .innerJoin(measurementUnits, eq(products.baseUnitId, measurementUnits.id))
        .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
        .leftJoin(taxMasters, eq(products.taxId, taxMasters.id))
        .leftJoin(publicProducts, eq(products.publicPublicationId, publicProducts.id))
        .where(whereClause)
        .orderBy(orderByClause)
        .limit(pageSize + 1)
        .offset(offset),
      db
        .select({ total: count() })
        .from(products)
        .innerJoin(productVariants, eq(productVariants.productId, products.id))
        .leftJoin(publicProducts, eq(products.publicPublicationId, publicProducts.id))
        .where(whereClause),
      db
        .select({
          totalProducts: count(),
          activeProducts: sql<number>`count(*) filter (where ${products.status} = 'active')`,
          draftProducts: sql<number>`count(*) filter (where ${products.status} = 'draft')`,
          publishedProducts: sql<number>`count(*) filter (where ${publicProducts.status} = 'published')`,
        })
        .from(products)
        .leftJoin(publicProducts, eq(products.publicPublicationId, publicProducts.id))
        .where(eq(products.organizationId, organizationId)),
      db
        .select({ id: productCategories.id, name: productCategories.name })
        .from(productCategories)
        .where(eq(productCategories.organizationId, organizationId))
        .orderBy(asc(productCategories.name)),
      db
        .select({ total: count() })
        .from(productVariants)
        .where(eq(productVariants.organizationId, organizationId)),
      db
        .select({
          name: sql<string>`coalesce(${productCategories.name}, 'Uncategorized')`,
          count: count(),
        })
        .from(products)
        .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
        .where(eq(products.organizationId, organizationId))
        .groupBy(productCategories.name)
        .orderBy(desc(count()))
        .limit(6),
    ]);

  const pageRows = rows.slice(0, pageSize);
  const ps = prodStatsRows[0];
  const totalProducts = Number(ps?.totalProducts ?? 0);

  return {
    items: pageRows.map((row) => ({
      id: row.id,
      productCode: row.productCode,
      name: row.name,
      productType: row.productType,
      status: row.status,
      categoryId: row.categoryId,
      categoryName: row.categoryName ?? "Uncategorized",
      unitCode: row.unitCode,
      sku: row.sku,
      barcode: row.barcode,
      brand: row.brand,
      hsnSacCode: row.hsnSacCode,
      taxRatePercent: row.taxRatePercent,
      retailPrice: row.retailPrice,
      wholesalePrice: row.wholesalePrice,
      referencePurchaseCost: includeCosts ? row.referencePurchaseCost : null,
      reorderLevel: row.reorderLevel,
      marketplaceStatus: row.marketplaceStatus,
      publicSlug: row.publicSlug,
      imageUrl: Array.isArray(row.publicImages) ? (row.publicImages[0]?.url ?? null) : null,
      updatedAt: row.updatedAt.toISOString(),
    })),
    totalCount: Number(countRows[0]?.total ?? 0),
    hasNextPage: rows.length > pageSize,
    page,
    pageSize,
    includeCosts,
    stats: {
      totalProducts,
      activeProducts: Number(ps?.activeProducts ?? 0),
      draftProducts: Number(ps?.draftProducts ?? 0),
      publishedProducts: Number(ps?.publishedProducts ?? 0),
      totalCategories: catRows.length,
      totalVariants: Number(variantCountRows[0]?.total ?? 0),
    },
    categories: catRows,
    categoryBreakdown: catBreakdownRows.map((c) => {
      const n = Number(c.count ?? 0);
      return {
        name: c.name,
        count: n,
        pct: totalProducts > 0 ? Number(((n / totalProducts) * 100).toFixed(1)) : 0,
      };
    }),
  };
}
