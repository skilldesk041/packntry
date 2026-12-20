import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Factory,
  Layers,
  Package,
  ShieldCheck,
  Truck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getPublishedCmsPage } from "@/modules/commerce/public-catalogue";

export const metadata: Metadata = {
  title: "About Packntry",
  description:
    "Learn about Packntry's disposable paper product manufacturing division, wholesale supply network, and independent Mera Vyapar business software ecosystem.",
};

const CORE_CAPABILITIES = [
  {
    icon: Factory,
    title: "Integrated Manufacturing",
    description:
      "Structured production planning, bill-of-materials tracking, and batch-level quality inspection for disposable paper and food packaging.",
  },
  {
    icon: Package,
    title: "Wholesale & Retail Supply",
    description:
      "Direct factory supply supporting retail packs, MOQ-based wholesale tiers, and regional distributor partnerships.",
  },
  {
    icon: Truck,
    title: "Trackable Fulfillment",
    description:
      "End-to-end warehouse picking, carton verification, and shipment tracking with transparent order status updates.",
  },
  {
    icon: ShieldCheck,
    title: "Strict Domain Isolation",
    description:
      "Packntry manufacturing operations and independent Mera Vyapar software accounts remain cleanly separated for security and reliability.",
  },
];

const PRODUCT_FOCUS = [
  "Paper Cups & Ripple Cups",
  "Paper Plates & Compartment Plates",
  "Paper Bowls & Meal Bowls",
  "Disposable Paper Glasses",
  "Food Trays & Takeaway Containers",
  "Custom & Bulk Packaging Materials",
];

async function AboutContent() {
  const cmsPage = await getPublishedCmsPage("about");

  return (
    <div>
      <section className="bg-brand-deep text-white">
        <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:py-18">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            About Packntry
          </p>
          <h1 className="mt-2 max-w-3xl font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            {cmsPage?.title ?? "Manufacturing & Business Technology Built for Growing Commerce"}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-emerald-100/85">
            {cmsPage?.summary ??
              "Packntry combines reliable disposable paper and food packaging manufacturing with wholesale distribution and access to independent Mera Vyapar business management software."}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/products">
              <Button size="lg" className="gap-2 bg-white text-brand-deep hover:bg-emerald-50">
                <span>Explore Product Catalogue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/business">
              <Button
                size="lg"
                variant="outline"
                className="border-emerald-400/50 text-white hover:bg-white/10"
              >
                Wholesale &amp; Bulk Enquiry
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[var(--public-max-width)] space-y-12 px-4 py-12 sm:px-6 lg:py-16">
        {cmsPage && cmsPage.sections.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {cmsPage.sections.map((section) => (
              <Card key={section.id}>
                <CardHeader>
                  <CardTitle>{section.heading}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">{section.body}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="border-border bg-surface">
              <CardHeader>
                <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-light text-brand-primary">
                  <Layers className="h-5 w-5" aria-hidden="true" />
                </div>
                <CardTitle>Manufacturing &amp; Packaging Division</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>
                  Packntry manufactures and supplies disposable paper cups, plates, bowls, glasses,
                  food trays, and food containers engineered for restaurants, cafes, caterers,
                  events, and retail shopkeepers.
                </p>
                <p>
                  Every production run is backed by raw-material batch tracking, quality inspection,
                  and structured master-carton packaging for consistent delivery.
                </p>
              </CardContent>
            </Card>

            <Card className="border-border bg-surface">
              <CardHeader>
                <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-light text-brand-primary">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <CardTitle>Independent Business Software Ecosystem</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
                <p>
                  Alongside physical packaging supply, Packntry promotes{" "}
                  <strong className="text-foreground">Mera Vyapar</strong> — an independently owned
                  and operated billing, inventory, and business management platform at{" "}
                  <a
                    href="https://vyapar.sbci.online/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-brand-primary hover:underline"
                  >
                    vyapar.sbci.online
                  </a>
                  .
                </p>
                <p>
                  Mera Vyapar operates with its own separate accounts, authentication, and database,
                  ensuring complete operational independence for business owners.
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        <section className="space-y-6">
          <div>
            <h2 className="font-heading text-2xl font-bold text-foreground">
              How Packntry Operates
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Built from the factory floor up to serve retail buyers, wholesale partners, and
              distributors.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="border-border bg-surface">
                  <CardHeader>
                    <span className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-light text-brand-primary">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <CardTitle className="text-base">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
                Product Scope
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold text-foreground">
                Core Packaging Categories
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Standardized GSM, capacity, and carton configurations tailored for hospitality, food
                delivery, retail shelves, and catering.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/manufacturing">
                  <Button variant="outline" size="sm">
                    View Manufacturing Process
                  </Button>
                </Link>
                <Link href="/distributors">
                  <Button size="sm">Apply as Distributor</Button>
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
              {PRODUCT_FOCUS.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2.5 rounded-lg border border-border bg-background px-4 py-3 text-sm font-medium text-foreground"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-brand-primary"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function AboutPage() {
  return (
    <PublicLayout>
      <Suspense fallback={<div className="p-12 text-sm text-muted-foreground">Loading...</div>}>
        <AboutContent />
      </Suspense>
    </PublicLayout>
  );
}
