import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { KeyValueList } from "@/components/data-display/DetailView";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Breadcrumbs } from "@/components/navigation/Navigation";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatINR } from "@/lib/utils";
import {
  getPublishedProductBySlug,
  getRelatedPublishedProducts,
} from "@/modules/commerce/public-catalogue";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);
  if (!product) {
    return { title: "Product Not Found" };
  }
  return {
    title: product.seoTitle ?? product.name,
    description: product.seoDescription ?? product.shortDescription,
  };
}

async function ProductDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ slug: string }>;
}) {
  const { slug } = await paramsPromise;
  const product = await getPublishedProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const related = await getRelatedPublishedProducts(product.categorySlug, product.id);

  return (
    <div className="mx-auto max-w-[var(--public-max-width)] space-y-8 px-4 py-12 sm:px-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Products", href: "/products" },
          { label: product.name },
        ]}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
            {product.categoryName}
          </p>
          <h1 className="text-3xl font-bold text-foreground">{product.name}</h1>
          <p className="text-base leading-relaxed text-muted-foreground">{product.description}</p>

          {product.specifications.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Specifications</CardTitle>
              </CardHeader>
              <CardContent>
                <KeyValueList items={product.specifications} />
              </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-5 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Product Enquiry</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="tabular-nums text-lg font-semibold text-foreground">
                {product.publicPriceInr ? formatINR(product.publicPriceInr) : "Request a Quote"}
              </p>
              {product.materialInfo && (
                <div>
                  <p className="text-xs font-medium uppercase text-muted-foreground">Material</p>
                  <p className="text-sm text-foreground">{product.materialInfo}</p>
                </div>
              )}
              {product.packagingInfo && (
                <div>
                  <p className="text-xs font-medium uppercase text-muted-foreground">Packaging</p>
                  <p className="text-sm text-foreground">{product.packagingInfo}</p>
                </div>
              )}
              <Link href={`/business?product=${encodeURIComponent(product.slug)}`}>
                <Button fullWidth>Request a Quote for This Product</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {related.length > 0 && (
        <section className="border-t border-border pt-8">
          <h2 className="text-xl font-bold text-foreground">Related Products</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {related.map((item) => (
              <Card key={item.id}>
                <CardHeader>
                  <CardTitle>{item.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <Link
                    href={`/products/${item.slug}`}
                    className="text-sm font-medium text-brand-primary hover:underline"
                  >
                    View Details →
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <PublicLayout>
      <Suspense fallback={<div className="p-12 text-sm text-muted-foreground">Loading...</div>}>
        <ProductDetailContent paramsPromise={params} />
      </Suspense>
    </PublicLayout>
  );
}
