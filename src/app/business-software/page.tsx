import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Layers,
  ShieldCheck,
  Store,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { getMeraVyaparPromotionConfig } from "@/modules/commerce/mera-vyapar-promo.server";

export const metadata: Metadata = {
  title: "Business Software — Mera Vyapar | Packntry",
  description:
    "Explore Mera Vyapar, an independently owned and operated business management and billing software for retailers, wholesalers, distributors, and business owners.",
  alternates: { canonical: "/business-software" },
};

const BUSINESS_FEATURES = [
  {
    icon: FileSpreadsheet,
    title: "GST Billing & Invoicing",
    desc: "Generate professional tax invoices, estimates, and credit notes for B2B and retail transactions.",
  },
  {
    icon: Layers,
    title: "Inventory & Stock Tracking",
    desc: "Monitor stock levels, low-stock alerts, and item-wise movement across your shop or warehouse.",
  },
  {
    icon: Store,
    title: "Retail, Wholesale & Distribution",
    desc: "Built for retail shops, wholesale suppliers, distributors, and multi-party trade workflows.",
  },
  {
    icon: BarChart3,
    title: "Sales, Purchase & Party Ledgers",
    desc: "Track receivables, payables, supplier bills, and business performance reports in one workspace.",
  },
];

async function BusinessSoftwareContent() {
  const promo = await getMeraVyaparPromotionConfig();

  return (
    <PublicLayout>
      <section className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-2 rounded-full bg-brand-light-green px-3 py-1 text-xs font-semibold text-brand-primary">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{promo.badgeText}</span>
            </p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              {promo.headline}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              {promo.description}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a href={promo.registerUrl} target="_blank" rel="noopener noreferrer">
                <Button className="gap-2">
                  <span>{promo.registerCtaLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </a>
              <a href={promo.accessUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" className="gap-2">
                  <span>{promo.accessCtaLabel}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </Button>
              </a>
            </div>

            <p className="mt-4 rounded-[var(--radius-md)] border border-border bg-muted-surface px-4 py-3 text-xs leading-relaxed text-muted-foreground">
              {promo.disclaimer}
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface shadow-sm">
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src={promo.imageUrl}
                  alt="Mera Vyapar business management and billing software interface"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 600px"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-surface py-14 lg:py-20">
        <div className="mx-auto max-w-[var(--public-max-width)] px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Designed for Retailers, Wholesalers &amp; Distributors
            </h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Manage everyday billing, stock, and accounting independently on the Mera Vyapar
              platform without mixing data with your PacknTry packaging orders.
            </p>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {BUSINESS_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-[var(--radius-lg)] border border-border bg-background p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-light-green text-brand-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-foreground">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feat.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 rounded-[var(--radius-lg)] border border-border bg-background p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
            <div className="space-y-1">
              <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <CheckCircle2 className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                <span>Ready to get started on Mera Vyapar?</span>
              </p>
              <p className="text-xs text-muted-foreground">
                Access the independent Mera Vyapar portal directly at vyapar.sbci.online.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-3 sm:mt-0">
              <a href={promo.registerUrl} target="_blank" rel="noopener noreferrer">
                <Button size="sm">{promo.registerCtaLabel}</Button>
              </a>
              <a href={promo.accessUrl} target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant="outline">
                  {promo.accessCtaLabel}
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

export default function BusinessSoftwarePage() {
  return (
    <Suspense
      fallback={
        <PublicLayout>
          <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-16 sm:px-6">
            <div className="h-80 animate-pulse rounded-[var(--radius-xl)] bg-muted-surface" />
          </div>
        </PublicLayout>
      }
    >
      <BusinessSoftwareContent />
    </Suspense>
  );
}
