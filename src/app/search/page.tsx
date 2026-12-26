import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { SearchResultsClient } from "@/components/public/SearchResultsClient";
import {
  getPublishedCategories,
  getPublishedSiteSettings,
  searchPublishedProducts,
} from "@/modules/commerce/public-catalogue";
import { productCatalogueQuerySchema } from "@/validations/public";

export const metadata: Metadata = {
  title: "Search Products",
  description:
    "Search Packntry's published disposable paper packaging, wholesale packs, and factory-direct products.",
  alternates: { canonical: "/search" },
};

type SearchPageParams = {
  q?: string;
  category?: string;
  material?: string;
  size?: string;
  wholesale?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
  page?: string;
};

async function SearchResultsContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<SearchPageParams>;
}) {
  const raw = await searchParamsPromise;
  const parsed = productCatalogueQuerySchema.safeParse({
    category: raw.category,
    search: raw.q,
    material: raw.material,
    sort: raw.sort,
    page: raw.page,
    pageSize: 12,
  });

  const query = parsed.success
    ? parsed.data
    : { page: 1, pageSize: 12, sort: "recommended" as const };

  const minPriceNum = raw.minPrice && raw.minPrice.trim() !== "" ? Number(raw.minPrice) : undefined;
  const maxPriceNum = raw.maxPrice && raw.maxPrice.trim() !== "" ? Number(raw.maxPrice) : undefined;
  const wholesaleOnly = raw.wholesale === "1";

  const [categories, searchResult, contactSettings] = await Promise.all([
    getPublishedCategories(),
    searchPublishedProducts({
      q: query.search,
      categorySlug: query.category,
      material: query.material,
      size: raw.size?.trim() || undefined,
      wholesaleOnly,
      minPrice: Number.isFinite(minPriceNum) ? minPriceNum : undefined,
      maxPrice: Number.isFinite(maxPriceNum) ? maxPriceNum : undefined,
      sort: query.sort,
      page: query.page,
      pageSize: query.pageSize,
    }),
    getPublishedSiteSettings("company_contact"),
  ]);

  return (
    <PublicLayout categories={categories} contactSettings={contactSettings}>
      <SearchResultsClient
        key={query.search ?? ""}
        query={query.search ?? ""}
        categories={categories}
        items={searchResult.items}
        totalCount={searchResult.totalCount}
        hasNextPage={searchResult.hasNextPage}
        page={query.page}
        selectedCategory={query.category}
        selectedMaterial={query.material}
        selectedSize={raw.size?.trim() || undefined}
        selectedWholesale={wholesaleOnly}
        selectedMinPrice={raw.minPrice?.trim() ?? ""}
        selectedMaxPrice={raw.maxPrice?.trim() ?? ""}
        selectedSort={query.sort}
        facets={searchResult.facets}
      />
    </PublicLayout>
  );
}

export default function SearchPage({ searchParams }: { searchParams: Promise<SearchPageParams> }) {
  return (
    <Suspense
      fallback={
        <PublicLayout>
          <div className="mx-auto max-w-[1440px] space-y-3 px-3 py-6 sm:px-6">
            <div className="h-10 w-64 animate-pulse rounded-lg bg-muted-surface" />
            <div className="h-32 animate-pulse rounded-xl bg-muted-surface" />
            <div className="h-32 animate-pulse rounded-xl bg-muted-surface" />
            <div className="h-32 animate-pulse rounded-xl bg-muted-surface" />
          </div>
        </PublicLayout>
      }
    >
      <SearchResultsContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
