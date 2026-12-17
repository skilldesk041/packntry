import { ArrowRight, Factory, Laptop, Package, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/feedback/Feedback";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { APP_IDENTITY } from "@/config/app";
import { getPublishedCategories } from "@/modules/commerce/public-catalogue";

async function PublishedCategoriesSection() {
  const categories = await getPublishedCategories();

  if (categories.length === 0) {
    return (
      <EmptyState
        icon={<Package className="h-7 w-7" aria-hidden="true" />}
        title="Product Catalogue Pending Publication"
        description="Published disposable paper and packaging product categories will appear here once added through Packntry content management."
        action={
          <Link href="/business">
            <Button>Submit a Business Enquiry</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((cat) => (
        <Card key={cat.id}>
          <CardHeader>
            <CardTitle>{cat.name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {cat.description && <p className="text-sm text-muted-foreground">{cat.description}</p>}
            <Link
              href={`/products?category=${encodeURIComponent(cat.slug)}`}
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-primary hover:underline"
            >
              <span>View products</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: APP_IDENTITY.name,
    description: APP_IDENTITY.description,
  };

  return (
    <PublicLayout>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero Section */}
      <section className="border-b border-border bg-surface">
        <div className="mx-auto grid max-w-[var(--public-max-width)] grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
              Packntry Corporate Platform
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Better products. Smarter businesses.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Packaging solutions and business technology for a growing India.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/products">
                <Button size="lg">Explore Products</Button>
              </Link>
              <Link href="/business">
                <Button variant="outline" size="lg">
                  Business Enquiry
                </Button>
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <Card className="bg-background p-8">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Factory className="h-6 w-6 text-brand-primary" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-foreground">
                    Manufacturing &amp; Packaging
                  </h2>
                </div>
                <p className="text-sm text-muted-foreground">
                  Disposable paper products including cups, plates, bowls, glasses, food trays, and
                  containers for B2B and B2C commerce.
                </p>
                <div className="border-t border-border pt-4 flex items-center gap-3">
                  <Laptop className="h-6 w-6 text-brand-accent" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-foreground">Mera Vyapar Software</h2>
                </div>
                <p className="text-sm text-muted-foreground">
                  Independent business billing and ERP software under Packntry&apos;s software
                  division.
                </p>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Business Divisions */}
      <section className="mx-auto max-w-[var(--public-max-width)] px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-bold text-foreground">Two Independent Business Divisions</h2>
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Manufacturing &amp; Packaging</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Focused on disposable paper products and packaging supplies for retail, foodservice,
                wholesale, and distribution partners.
              </p>
              <Link
                href="/manufacturing"
                className="inline-flex items-center gap-1 text-sm font-medium text-brand-primary hover:underline"
              >
                <span>Manufacturing overview</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Software &amp; Technology — Mera Vyapar</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Independent business billing and ERP software designed with strict operational
                isolation from Packntry&apos;s manufacturing division.
              </p>
              <Link
                href="/software/mera-vyapar"
                className="inline-flex items-center gap-1 text-sm font-medium text-brand-primary hover:underline"
              >
                <span>Explore Mera Vyapar</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Product Categories (Database-Backed) */}
      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-16 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Product Categories</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Genuine published categories from the Packntry catalogue.
              </p>
            </div>
            <Link
              href="/products"
              className="text-sm font-medium text-brand-primary hover:underline"
            >
              Browse all products →
            </Link>
          </div>
          <Suspense
            fallback={
              <div className="h-40 animate-pulse rounded-[var(--radius-lg)] bg-muted-surface" />
            }
          >
            <PublishedCategoriesSection />
          </Suspense>
        </div>
      </section>

      {/* Manufacturing, B2B & Distributor Opportunities */}
      <section className="mx-auto max-w-[var(--public-max-width)] px-4 py-16 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-brand-primary" aria-hidden="true" />
                <span>Quality &amp; Inspection</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Structured material selection, production quality checks, packaging standards, and
                dispatch preparation.
              </p>
              <Link
                href="/quality"
                className="text-sm font-medium text-brand-primary hover:underline"
              >
                Quality standards →
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>B2B &amp; Wholesale</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Serving retailers, wholesalers, restaurants, cafes, caterers, and event businesses
                through structured quotation enquiries.
              </p>
              <Link
                href="/business"
                className="text-sm font-medium text-brand-primary hover:underline"
              >
                Request a B2B quote →
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Distributor Opportunities</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Apply to become a regional distribution partner. Applications are reviewed by
                Packntry administration.
              </p>
              <Link
                href="/distributors"
                className="text-sm font-medium text-brand-primary hover:underline"
              >
                Become a distributor →
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Final Contact CTA */}
      <section className="border-t border-border bg-brand-secondary text-white">
        <div className="mx-auto flex max-w-[var(--public-max-width)] flex-col items-start justify-between gap-6 px-4 py-14 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="text-2xl font-bold">Ready to discuss packaging or software?</h2>
            <p className="mt-1 text-sm text-slate-300">
              Submit a business enquiry, distributor application, or general contact request.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/contact">
              <Button variant="primary" size="lg">
                Contact Packntry
              </Button>
            </Link>
            <Link href="/distributors">
              <Button variant="outline" size="lg" className="bg-white text-foreground">
                Distributor Application
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
