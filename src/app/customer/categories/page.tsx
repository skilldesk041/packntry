import type { Metadata } from "next";
import { ArrowRight, Layers } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/feedback/Feedback";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getPublishedCategories } from "@/modules/commerce/customer-portal-service";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Categories — Customer Portal",
  robots: { index: false, follow: false },
};

async function CategoriesContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Fcategories");
  }

  const categories = await getPublishedCategories();

  return (
    <div className="space-y-6">
      {categories.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <EmptyState
              title="No Categories Published"
              description="Product categories published to the Packntry marketplace will appear here."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/customer/products?category=${encodeURIComponent(cat.slug)}`}
              className="group block"
            >
              <Card className="h-full transition-colors group-hover:border-brand-primary/50">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-light-green text-brand-primary">
                    <Layers className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary"
                    aria-hidden="true"
                  />
                </CardHeader>
                <CardContent className="space-y-1">
                  <CardTitle className="text-base">{cat.name}</CardTitle>
                  {cat.description && (
                    <p className="line-clamp-2 text-xs text-muted-foreground">{cat.description}</p>
                  )}
                  <p className="pt-1 text-xs font-medium text-brand-primary">
                    {cat.productCount} published {cat.productCount === 1 ? "product" : "products"}
                  </p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CustomerCategoriesPage() {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading categories...</div>}
    >
      <CategoriesContent />
    </Suspense>
  );
}
