import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  CustomerProductsClient,
  type CustomerCategoryItem,
  type CustomerProductItem,
} from "@/components/customer/CustomerProductsClient";
import { getServerEnv } from "@/config/env";
import { getSession } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import { publicCategories, publicProducts } from "@/server/db/schema";

export const metadata: Metadata = {
  title: "Browse Products — Customer Portal",
  robots: { index: false, follow: false },
};

function ProductsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-muted-surface" />
      <div className="h-10 w-full animate-pulse rounded-xl bg-muted-surface" />
      <div className="flex gap-2.5 overflow-hidden">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-20 w-20 shrink-0 animate-pulse rounded-xl bg-muted-surface" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="h-72 animate-pulse rounded-2xl border border-border bg-surface p-3"
          />
        ))}
      </div>
    </div>
  );
}

async function loadCustomerCatalog(): Promise<{
  items: CustomerProductItem[];
  categories: CustomerCategoryItem[];
}> {
  if (!getServerEnv().DATABASE_URL) {
    return { items: [], categories: [] };
  }
  const db = getDb();
  const [rows, catRows] = await Promise.all([
    db
      .select({
        id: publicProducts.id,
        slug: publicProducts.slug,
        name: publicProducts.name,
        shortDescription: publicProducts.shortDescription,
        publicPriceInr: publicProducts.publicPriceInr,
        images: publicProducts.images,
        materialInfo: publicProducts.materialInfo,
        packagingInfo: publicProducts.packagingInfo,
        variants: publicProducts.variants,
        publishedAt: publicProducts.publishedAt,
        createdAt: publicProducts.createdAt,
        categoryId: publicCategories.id,
        categorySlug: publicCategories.slug,
        categoryName: publicCategories.name,
      })
      .from(publicProducts)
      .innerJoin(publicCategories, eq(publicProducts.categoryId, publicCategories.id))
      .where(eq(publicProducts.status, "published"))
      .orderBy(
        publicProducts.displayOrder,
        desc(publicProducts.publishedAt),
        desc(publicProducts.createdAt)
      ),
    db
      .select({
        id: publicCategories.id,
        slug: publicCategories.slug,
        name: publicCategories.name,
      })
      .from(publicCategories)
      .where(eq(publicCategories.status, "published"))
      .orderBy(publicCategories.displayOrder, publicCategories.name),
  ]);

  const nowMs = Date.now();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

  return {
    items: rows.map((r) => {
      const pubDate = r.publishedAt ?? r.createdAt;
      const isNew = nowMs - pubDate.getTime() <= thirtyDaysMs;
      return {
        id: r.id,
        slug: r.slug,
        name: r.name,
        shortDescription: r.shortDescription,
        publicPriceInr: r.publicPriceInr,
        categoryId: r.categoryId,
        categorySlug: r.categorySlug,
        categoryName: r.categoryName,
        imageUrl: r.images?.[0]?.url ?? null,
        materialInfo: r.materialInfo,
        packagingInfo: r.packagingInfo,
        variants: Array.isArray(r.variants) ? r.variants : [],
        publishedAt: pubDate.toISOString(),
        isNew,
      };
    }),
    categories: catRows,
  };
}

async function CustomerProductsContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Fproducts");
  }

  let items: CustomerProductItem[] = [];
  let categories: CustomerCategoryItem[] = [];

  try {
    const result = await loadCustomerCatalog();
    items = result.items;
    categories = result.categories;
  } catch {
    items = [];
    categories = [];
  }

  return <CustomerProductsClient products={items} categories={categories} />;
}

export default function CustomerProductsPage() {
  return (
    <Suspense fallback={<ProductsSkeleton />}>
      <CustomerProductsContent />
    </Suspense>
  );
}
