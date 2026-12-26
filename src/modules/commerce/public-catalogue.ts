import "server-only";
import { and, asc, desc, eq, ilike, ne, or } from "drizzle-orm";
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
