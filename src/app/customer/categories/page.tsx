import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CustomerCategoriesClient } from "@/components/customer/CustomerCategoriesClient";
import { getPublishedCategories } from "@/modules/commerce/customer-portal-service";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Categories — Customer Portal",
  robots: { index: false, follow: false },
};

function CategoriesSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-label="Loading categories">
      <div className="space-y-2">
        <div className="h-7 w-48 rounded-md bg-muted-surface" />
        <div className="h-4 w-72 rounded-md bg-muted-surface" />
      </div>
      <div className="h-10 w-full rounded-xl bg-muted-surface" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-44 rounded-2xl bg-muted-surface" />
        ))}
      </div>
    </div>
  );
}

async function CategoriesContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Fcategories");
  }

  const categories = await getPublishedCategories();
  const serialized = categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    displayOrder: c.displayOrder,
    productCount: c.productCount,
    createdAt: c.createdAt.toISOString(),
  }));

  return <CustomerCategoriesClient initialCategories={serialized} />;
}

export default function CustomerCategoriesPage() {
  return (
    <Suspense fallback={<CategoriesSkeleton />}>
      <CategoriesContent />
    </Suspense>
  );
}
