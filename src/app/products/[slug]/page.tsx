import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Breadcrumbs } from "@/components/navigation/Navigation";
import { ProductDetailClient } from "@/components/public/ProductDetailClient";
import {
  getPublishedCategories,
  getPublishedProductBySlug,
  getPublishedSiteSettings,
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
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: product.seoTitle ?? product.name,
      description: product.seoDescription ?? product.shortDescription,
      images: product.images[0]?.url ? [{ url: product.images[0].url }] : undefined,
    },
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

  const [categories, related, contactSettings] = await Promise.all([
    getPublishedCategories(),
    getRelatedPublishedProducts(product.categorySlug, product.id),
    getPublishedSiteSettings("company_contact"),
  ]);

  const whatsappNumber =
    typeof contactSettings?.whatsapp === "string"
      ? contactSettings.whatsapp
      : typeof contactSettings?.phone === "string"
        ? contactSettings.phone
        : null;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription,
    category: product.categoryName,
    ...(product.images[0]?.url ? { image: product.images[0].url } : {}),
  };

  return (
    <PublicLayout categories={categories} contactSettings={contactSettings}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <div className="mx-auto max-w-[var(--public-max-width)] space-y-6 px-4 py-8 sm:px-6 lg:py-10">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Products", href: "/products" },
            {
              label: product.categoryName,
              href: `/products?category=${encodeURIComponent(product.categorySlug)}`,
            },
            { label: product.name },
          ]}
        />
        <ProductDetailClient product={product} related={related} whatsappNumber={whatsappNumber} />
      </div>
    </PublicLayout>
  );
}

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={
        <PublicLayout>
          <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-12 sm:px-6">
            <div className="h-96 animate-pulse rounded-[var(--radius-xl)] bg-muted-surface" />
          </div>
        </PublicLayout>
      }
    >
      <ProductDetailContent paramsPromise={params} />
    </Suspense>
  );
}
