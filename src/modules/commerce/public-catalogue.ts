import "server-only";
import { and, asc, count, desc, eq, gte, ilike, lte, ne, or, sql } from "drizzle-orm";
import { cache } from "react";
import { getServerEnv } from "@/config/env";
import { getDb } from "@/server/db/client";
import {
  cmsPages,
  publicCategories,
  publicProducts,
  siteSettings,
  type CmsSectionData,
  type ProductImageMeta,
  type ProductSpecificationItem,
} from "@/server/db/schema";
import type { ProductSortOption } from "@/validations/public";

export interface PublicCategorySummary {
  id: string;
  slug: string;
  name: string;
  description: string | null;
}

export interface PublicProductSummary {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  categorySlug: string;
  categoryName: string;
  images: ProductImageMeta[];
  variants: string[];
  materialInfo: string | null;
  packagingInfo: string | null;
  publicPriceInr: string | null;
}

export interface PublicProductDetail extends PublicProductSummary {
  description: string;
  specifications: ProductSpecificationItem[];
  materialInfo: string | null;
  packagingInfo: string | null;
  variants: string[];
  seoTitle: string | null;
  seoDescription: string | null;
}

export interface PublicCmsPageData {
  slug: string;
  title: string;
  summary: string | null;
  sections: CmsSectionData[];
  seoTitle: string | null;
  seoDescription: string | null;
}

function isDatabaseConfigured(): boolean {
  try {
    return Boolean(getServerEnv().DATABASE_URL);
  } catch {
    return false;
  }
}

export const getPublishedCategories = cache(async (): Promise<PublicCategorySummary[]> => {
  if (!isDatabaseConfigured()) return [];
  try {
    const db = getDb();
    return await db
      .select({
        id: publicCategories.id,
        slug: publicCategories.slug,
        name: publicCategories.name,
        description: publicCategories.description,
      })
      .from(publicCategories)
      .where(eq(publicCategories.status, "published"))
      .orderBy(asc(publicCategories.displayOrder), asc(publicCategories.name))
      .limit(24);
  } catch {
    return [];
  }
});

export async function getPublishedProducts(params?: {
  categorySlug?: string;
  search?: string;
  material?: string;
  sort?: ProductSortOption;
  page?: number;
  pageSize?: number;
}): Promise<{ items: PublicProductSummary[]; hasNextPage: boolean }> {
  if (!isDatabaseConfigured()) {
    return { items: [], hasNextPage: false };
  }

  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(24, Math.max(1, params?.pageSize ?? 12));
  const offset = (page - 1) * pageSize;

  try {
    const db = getDb();
    const conditions = [
      eq(publicProducts.status, "published"),
      eq(publicCategories.status, "published"),
    ];

    if (params?.categorySlug) {
      conditions.push(eq(publicCategories.slug, params.categorySlug));
    }
    if (params?.material) {
      conditions.push(ilike(publicProducts.materialInfo, `%${params.material}%`));
    }
    if (params?.search) {
      const pattern = `%${params.search}%`;
      const searchCond = or(
        ilike(publicProducts.name, pattern),
        ilike(publicProducts.shortDescription, pattern),
        ilike(publicProducts.description, pattern),
        ilike(publicProducts.materialInfo, pattern)
      );
      if (searchCond) conditions.push(searchCond);
    }

    const orderClauses = (() => {
      switch (params?.sort) {
        case "newest":
          return [desc(publicProducts.createdAt), asc(publicProducts.name)];
        case "name_asc":
          return [asc(publicProducts.name)];
        case "name_desc":
          return [desc(publicProducts.name)];
        case "price_asc":
          return [asc(publicProducts.publicPriceInr), asc(publicProducts.displayOrder)];
        case "price_desc":
          return [desc(publicProducts.publicPriceInr), asc(publicProducts.displayOrder)];
        case "recommended":
        default:
          return [asc(publicProducts.displayOrder), asc(publicProducts.name)];
      }
    })();

    const rows = await db
      .select({
        id: publicProducts.id,
        slug: publicProducts.slug,
        name: publicProducts.name,
        shortDescription: publicProducts.shortDescription,
        categorySlug: publicCategories.slug,
        categoryName: publicCategories.name,
        images: publicProducts.images,
        variants: publicProducts.variants,
        materialInfo: publicProducts.materialInfo,
        packagingInfo: publicProducts.packagingInfo,
        publicPriceInr: publicProducts.publicPriceInr,
      })
      .from(publicProducts)
      .innerJoin(publicCategories, eq(publicProducts.categoryId, publicCategories.id))
      .where(and(...conditions))
      .orderBy(...orderClauses)
      .limit(pageSize + 1)
      .offset(offset);

    const hasNextPage = rows.length > pageSize;
    return {
      items: rows.slice(0, pageSize),
      hasNextPage,
    };
  } catch {
    return { items: [], hasNextPage: false };
  }
}

export interface SearchProductsResult {
  items: PublicProductSummary[];
  totalCount: number;
  hasNextPage: boolean;
  facets: {
    materials: string[];
    sizes: string[];
  };
}

/**
 * Multi-word, parameterized server-side product search with real SQL COUNT(*)
 * and safe public-only columns. Never leaks drafts, costs, or private factory data.
 */
export async function searchPublishedProducts(params?: {
  q?: string;
  categorySlug?: string;
  material?: string;
  size?: string;
  wholesaleOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSortOption;
  page?: number;
  pageSize?: number;
}): Promise<SearchProductsResult> {
  if (!isDatabaseConfigured()) {
    return { items: [], totalCount: 0, hasNextPage: false, facets: { materials: [], sizes: [] } };
  }

  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(24, Math.max(1, params?.pageSize ?? 12));
  const offset = (page - 1) * pageSize;

  try {
    const db = getDb();
    const conditions = [
      eq(publicProducts.status, "published"),
      eq(publicCategories.status, "published"),
    ];

    if (params?.categorySlug) {
      conditions.push(eq(publicCategories.slug, params.categorySlug));
    }
    if (params?.material) {
      conditions.push(ilike(publicProducts.materialInfo, `%${params.material}%`));
    }
    if (params?.size) {
      const sizePattern = `%${params.size}%`;
      const sizeCond = or(
        ilike(publicProducts.name, sizePattern),
        ilike(publicProducts.shortDescription, sizePattern),
        ilike(publicProducts.packagingInfo, sizePattern),
        sql`${publicProducts.variants}::text ILIKE ${sizePattern}`
      );
      if (sizeCond) conditions.push(sizeCond);
    }
    if (params?.wholesaleOnly) {
      const bulkCond = or(
        sql`NULLIF(TRIM(COALESCE(${publicProducts.packagingInfo}, '')), '') IS NOT NULL`,
        ilike(publicProducts.shortDescription, "%bulk%"),
        ilike(publicProducts.shortDescription, "%carton%"),
        ilike(publicProducts.shortDescription, "%pack%"),
        ilike(publicProducts.shortDescription, "%wholesale%")
      );
      if (bulkCond) conditions.push(bulkCond);
    }
    if (typeof params?.minPrice === "number" && Number.isFinite(params.minPrice)) {
      conditions.push(gte(publicProducts.publicPriceInr, params.minPrice.toFixed(2)));
    }
    if (typeof params?.maxPrice === "number" && Number.isFinite(params.maxPrice)) {
      conditions.push(lte(publicProducts.publicPriceInr, params.maxPrice.toFixed(2)));
    }

    const rawQuery = (params?.q ?? "").trim();
    if (rawQuery.length > 0) {
      const tokens = rawQuery
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length > 0)
        .slice(0, 6);

      for (const token of tokens) {
        const pattern = `%${token}%`;
        const tokenCond = or(
          ilike(publicProducts.name, pattern),
          ilike(publicProducts.shortDescription, pattern),
          ilike(publicProducts.description, pattern),
          ilike(publicProducts.materialInfo, pattern),
          ilike(publicProducts.packagingInfo, pattern),
          ilike(publicCategories.name, pattern),
          sql`${publicProducts.variants}::text ILIKE ${pattern}`,
          sql`${publicProducts.specifications}::text ILIKE ${pattern}`
        );
        if (tokenCond) conditions.push(tokenCond);
      }
    }

    const orderClauses = (() => {
      switch (params?.sort) {
        case "newest":
          return [desc(publicProducts.createdAt), asc(publicProducts.name)];
        case "name_asc":
          return [asc(publicProducts.name)];
        case "name_desc":
          return [desc(publicProducts.name)];
        case "price_asc":
          return [asc(publicProducts.publicPriceInr), asc(publicProducts.displayOrder)];
        case "price_desc":
          return [desc(publicProducts.publicPriceInr), asc(publicProducts.displayOrder)];
        case "recommended":
        default:
          return [asc(publicProducts.displayOrder), asc(publicProducts.name)];
      }
    })();

    const whereClause = and(...conditions);

    const [rows, countRows] = await Promise.all([
      db
        .select({
          id: publicProducts.id,
          slug: publicProducts.slug,
          name: publicProducts.name,
          shortDescription: publicProducts.shortDescription,
          categorySlug: publicCategories.slug,
          categoryName: publicCategories.name,
          images: publicProducts.images,
          variants: publicProducts.variants,
          materialInfo: publicProducts.materialInfo,
          packagingInfo: publicProducts.packagingInfo,
          publicPriceInr: publicProducts.publicPriceInr,
        })
        .from(publicProducts)
        .innerJoin(publicCategories, eq(publicProducts.categoryId, publicCategories.id))
        .where(whereClause)
        .orderBy(...orderClauses)
        .limit(pageSize + 1)
        .offset(offset),
      db
        .select({ total: count() })
        .from(publicProducts)
        .innerJoin(publicCategories, eq(publicProducts.categoryId, publicCategories.id))
        .where(whereClause),
    ]);

    const items = rows.slice(0, pageSize);
    const totalCount = Number(countRows[0]?.total ?? 0);
    const materials = Array.from(
      new Set(items.map((i) => i.materialInfo?.trim()).filter((m): m is string => Boolean(m)))
    );
    const sizes = Array.from(
      new Set(
        items
          .flatMap((i) => i.variants)
          .map((v) => v.trim())
          .filter((v) => Boolean(v) && v.toLowerCase() !== "default")
      )
    );

    return {
      items,
      totalCount,
      hasNextPage: rows.length > pageSize,
      facets: { materials, sizes },
    };
  } catch {
    return { items: [], totalCount: 0, hasNextPage: false, facets: { materials: [], sizes: [] } };
  }
}

export const getPublishedProductBySlug = cache(
  async (slug: string): Promise<PublicProductDetail | null> => {
    if (!isDatabaseConfigured()) return null;
    try {
      const db = getDb();
      const [row] = await db
        .select({
          id: publicProducts.id,
          slug: publicProducts.slug,
          name: publicProducts.name,
          shortDescription: publicProducts.shortDescription,
          description: publicProducts.description,
          specifications: publicProducts.specifications,
          materialInfo: publicProducts.materialInfo,
          packagingInfo: publicProducts.packagingInfo,
          images: publicProducts.images,
          variants: publicProducts.variants,
          publicPriceInr: publicProducts.publicPriceInr,
          seoTitle: publicProducts.seoTitle,
          seoDescription: publicProducts.seoDescription,
          categorySlug: publicCategories.slug,
          categoryName: publicCategories.name,
        })
        .from(publicProducts)
        .innerJoin(publicCategories, eq(publicProducts.categoryId, publicCategories.id))
        .where(
          and(
            eq(publicProducts.slug, slug),
            eq(publicProducts.status, "published"),
            eq(publicCategories.status, "published")
          )
        )
        .limit(1);

      return row ?? null;
    } catch {
      return null;
    }
  }
);

export async function getRelatedPublishedProducts(
  categorySlug: string,
  excludeProductId: string
): Promise<PublicProductSummary[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    const db = getDb();
    return await db
      .select({
        id: publicProducts.id,
        slug: publicProducts.slug,
        name: publicProducts.name,
        shortDescription: publicProducts.shortDescription,
        categorySlug: publicCategories.slug,
        categoryName: publicCategories.name,
        images: publicProducts.images,
        variants: publicProducts.variants,
        materialInfo: publicProducts.materialInfo,
        packagingInfo: publicProducts.packagingInfo,
        publicPriceInr: publicProducts.publicPriceInr,
      })
      .from(publicProducts)
      .innerJoin(publicCategories, eq(publicProducts.categoryId, publicCategories.id))
      .where(
        and(
          eq(publicCategories.slug, categorySlug),
          eq(publicProducts.status, "published"),
          eq(publicCategories.status, "published"),
          ne(publicProducts.id, excludeProductId)
        )
      )
      .orderBy(asc(publicProducts.displayOrder), asc(publicProducts.name))
      .limit(6);
  } catch {
    return [];
  }
}

export const getPublishedCmsPage = cache(
  async (slug: string): Promise<PublicCmsPageData | null> => {
    if (!isDatabaseConfigured()) return null;
    try {
      const db = getDb();
      const [row] = await db
        .select({
          slug: cmsPages.slug,
          title: cmsPages.title,
          summary: cmsPages.summary,
          sections: cmsPages.sections,
          seoTitle: cmsPages.seoTitle,
          seoDescription: cmsPages.seoDescription,
        })
        .from(cmsPages)
        .where(and(eq(cmsPages.slug, slug), eq(cmsPages.status, "published")))
        .limit(1);

      return row ?? null;
    } catch {
      return null;
    }
  }
);

export const getPublishedSiteSettings = cache(
  async (key: string): Promise<Record<string, unknown> | null> => {
    if (!isDatabaseConfigured()) return null;
    try {
      const db = getDb();
      const [row] = await db
        .select({ value: siteSettings.value })
        .from(siteSettings)
        .where(and(eq(siteSettings.key, key), eq(siteSettings.status, "published")))
        .limit(1);
      return row?.value ?? null;
    } catch {
      return null;
    }
  }
);

export interface PublicLandingData {
  categories: PublicCategorySummary[];
  featuredProducts: PublicProductSummary[];
  homeCms: PublicCmsPageData | null;
  contactSettings: Record<string, unknown> | null;
  landingSettings: Record<string, unknown> | null;
}

export const getPublicLandingData = cache(async (): Promise<PublicLandingData> => {
  if (!isDatabaseConfigured()) {
    return {
      categories: [],
      featuredProducts: [],
      homeCms: null,
      contactSettings: null,
      landingSettings: null,
    };
  }

  const [categories, homeCms, contactSettings, landingSettings] = await Promise.all([
    getPublishedCategories(),
    getPublishedCmsPage("home"),
    getPublishedSiteSettings("company_contact"),
    getPublishedSiteSettings("landing_config"),
  ]);

  const { items: publishedItems } = await getPublishedProducts({ page: 1, pageSize: 12 });
  let featuredProducts: PublicProductSummary[] = [];
  const featuredSlugsRaw = landingSettings?.featuredProductSlugs;
  if (Array.isArray(featuredSlugsRaw) && featuredSlugsRaw.length > 0) {
    const allowedSlugs = featuredSlugsRaw.filter(
      (s): s is string => typeof s === "string" && s.length > 0
    );
    if (allowedSlugs.length > 0) {
      const prioritized = publishedItems.filter((item) => allowedSlugs.includes(item.slug));
      const remaining = publishedItems.filter((item) => !allowedSlugs.includes(item.slug));
      featuredProducts = [...prioritized, ...remaining].slice(0, 8);
    }
  }
  if (featuredProducts.length === 0) {
    featuredProducts = publishedItems.slice(0, 8);
  }

  return {
    categories,
    featuredProducts,
    homeCms,
    contactSettings,
    landingSettings,
  };
});
