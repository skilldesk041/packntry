import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { ProductCatalogueClient } from "@/components/public/ProductCatalogueClient";
import {
  getPublishedCategories,
  getPublishedProducts,
  getPublishedSiteSettings,
} from "@/modules/commerce/public-catalogue";
import { productCatalogueQuerySchema } from "@/validations/public";

export const metadata: Metadata = {
  title: "Product Catalogue",
  description:
    "Browse published disposable paper products and packaging supplies manufactured by Packntry.",
  alternates: { canonical: "/products" },
};

async function ProductsCatalogueContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{
    category?: string;
    search?: string;
    material?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const raw = await searchParamsPromise;
  const parsed = productCatalogueQuerySchema.safeParse(raw);
  const query = parsed.success
    ? parsed.data
    : { page: 1, pageSize: 12, sort: "recommended" as const };

  const [categories, products, newestProducts, contactSettings] = await Promise.all([
    getPublishedCategories(),
    getPublishedProducts({
      categorySlug: query.category,
      search: query.search,
      material: query.material,
      sort: query.sort,
      page: query.page,
      pageSize: query.pageSize,
    }),
    getPublishedProducts({
      sort: "newest",
      page: 1,
      pageSize: 6,
    }),
    getPublishedSiteSettings("company_contact"),
  ]);

  return (
    <PublicLayout categories={categories} contactSettings={contactSettings}>
      <ProductCatalogueClient
        categories={categories}
        items={products.items}
        newArrivals={newestProducts.items}
        hasNextPage={products.hasNextPage}
        page={query.page}
        selectedCategory={query.category}
        selectedSearch={query.search}
        selectedMaterial={query.material}
        selectedSort={query.sort}
      />
    </PublicLayout>
  );
}

export default function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    search?: string;
    material?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <PublicLayout>
          <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-12 sm:px-6">
            <div className="h-80 animate-pulse rounded-[var(--radius-xl)] bg-muted-surface" />
          </div>
        </PublicLayout>
      }
    >
      <ProductsCatalogueContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
