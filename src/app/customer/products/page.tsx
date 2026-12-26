import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CustomerProductsClient } from "@/components/customer/CustomerProductsClient";
import { getServerEnv } from "@/config/env";
import { getSession } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import { publicCategories, publicProducts } from "@/server/db/schema";

export const metadata: Metadata = {
  title: "Browse Products — Customer Portal",
  robots: { index: false, follow: false },
};

async function CustomerProductsContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Fproducts");
  }

  let items: {
    id: string;
    slug: string;
    name: string;
    shortDescription: string;
    publicPriceInr: string | null;
    categoryName: string;
    imageUrl: string | null;
  }[] = [];

  try {
    if (getServerEnv().DATABASE_URL) {
      const db = getDb();
      const rows = await db
        .select({
          id: publicProducts.id,
          slug: publicProducts.slug,
          name: publicProducts.name,
          shortDescription: publicProducts.shortDescription,
          publicPriceInr: publicProducts.publicPriceInr,
          images: publicProducts.images,
          categoryName: publicCategories.name,
        })
        .from(publicProducts)
        .innerJoin(publicCategories, eq(publicProducts.categoryId, publicCategories.id))
        .where(eq(publicProducts.status, "published"))
        .orderBy(desc(publicProducts.publishedAt), desc(publicProducts.createdAt));

      items = rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        shortDescription: r.shortDescription,
        publicPriceInr: r.publicPriceInr,
        categoryName: r.categoryName,
        imageUrl: r.images?.[0]?.url ?? null,
      }));
    }
  } catch {
    items = [];
  }

  return <CustomerProductsClient products={items} />;
}

export default function CustomerProductsPage() {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading products...</div>}
    >
      <CustomerProductsContent />
    </Suspense>
  );
}
