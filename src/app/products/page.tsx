import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/feedback/Feedback";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatINR } from "@/lib/utils";
import { getPublishedCategories, getPublishedProducts } from "@/modules/commerce/public-catalogue";

export const metadata: Metadata = {
  title: "Product Catalogue",
  description:
    "Browse published disposable paper products and packaging supplies manufactured by Packntry.",
};

async function ProductsCatalogueContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ category?: string; search?: string; page?: string }>;
}) {
  const sp = await searchParamsPromise;
  const page = Math.max(1, Number(sp.page || 1) || 1);

  const [categories, products] = await Promise.all([
    getPublishedCategories(),
    getPublishedProducts({
      categorySlug: sp.category,
      search: sp.search,
      page,
      pageSize: 12,
    }),
  ]);

  return (
    <div className="mx-auto max-w-[var(--public-max-width)] space-y-8 px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
            Catalogue
          </p>
          <h1 className="mt-2 text-3xl font-bold text-foreground">Product Catalogue</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Only genuine published products from Packntry&apos;s catalogue are shown here.
          </p>
        </div>
        <Link href="/business">
          <Button>Request B2B Quote</Button>
        </Link>
      </div>

      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Link
            href="/products"
            className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted-surface"
          >
            All Categories
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${encodeURIComponent(cat.slug)}`}
              className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted-surface"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      )}

      {products.items.length === 0 ? (
        <EmptyState
          title="No Published Products Available"
          description="No products matching your criteria have been published yet. Submit a business enquiry for custom or wholesale packaging requirements."
          action={
            <Link href="/business">
              <Button>Submit Business Enquiry</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.items.map((item) => (
              <Card key={item.id} className="flex flex-col justify-between">
                <CardHeader>
                  <p className="text-xs font-medium text-muted-foreground">{item.categoryName}</p>
                  <CardTitle>{item.name}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <p className="text-sm text-muted-foreground">{item.shortDescription}</p>
                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <span className="tabular-nums text-sm font-semibold text-foreground">
                      {item.publicPriceInr ? formatINR(item.publicPriceInr) : "Request Quote"}
                    </span>
                    <Link
                      href={`/products/${item.slug}`}
                      className="text-sm font-medium text-brand-primary hover:underline"
                    >
                      View Details →
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4 text-sm">
            {page > 1 ? (
              <Link
                href={`/products?page=${page - 1}${sp.category ? `&category=${encodeURIComponent(sp.category)}` : ""}`}
                className="font-medium text-brand-primary hover:underline"
              >
                ← Previous Page
              </Link>
            ) : (
              <span />
            )}
            {products.hasNextPage && (
              <Link
                href={`/products?page=${page + 1}${sp.category ? `&category=${encodeURIComponent(sp.category)}` : ""}`}
                className="font-medium text-brand-primary hover:underline"
              >
                Next Page →
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; search?: string; page?: string }>;
}) {
  return (
    <PublicLayout>
      <Suspense fallback={<div className="p-12 text-sm text-muted-foreground">Loading...</div>}>
        <ProductsCatalogueContent searchParamsPromise={searchParams} />
      </Suspense>
    </PublicLayout>
  );
}
