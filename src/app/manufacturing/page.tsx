import {
  ArrowRight,
  Boxes,
  ClipboardCheck,
  Cog,
  FileCheck2,
  Layers,
  PackageCheck,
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
  title: "Manufacturing",
  description:
    "Overview of Packntry's disposable paper product manufacturing workflow, raw material sourcing, batch traceability, quality inspection, and dispatch.",
};

const WORKFLOW_STAGES = [
  {
    step: "01",
    icon: Layers,
    title: "Raw Material Verification",
    description:
      "Food-grade paperboard, PE-coated sheets, inks, and master packaging cartons are checked against GSM, thickness, and supplier specifications upon receipt.",
  },
  {
    step: "02",
    icon: FileCheck2,
    title: "Bill of Materials & Planning",
    description:
      "Version-controlled BOMs calculate exact paperboard and consumable requirements before manufacturing orders are released to the floor.",
  },
  {
    step: "03",
    icon: Cog,
    title: "Forming, Cupping & Pressing",
    description:
      "Dedicated forming and die-cutting lines produce paper cups, plates, bowls, glasses, and food trays under operator and shift supervision.",
  },
  {
    step: "04",
    icon: ClipboardCheck,
    title: "In-Process & Batch QC",
    description:
      "Production batches undergo leak, seam, rim, dimension, and visual inspections before finished goods are approved into sellable stock.",
  },
  {
    step: "05",
    icon: Boxes,
    title: "Hygienic Unit & Carton Packing",
    description:
      "Approved products are counted into sleeves, packets, and labeled master cartons with batch references for wholesale and retail fulfillment.",
  },
  {
    step: "06",
    icon: Truck,
    title: "Warehouse Allocation & Dispatch",
    description:
      "Finished goods are allocated to customer orders, picked, verified, and dispatched with full shipment tracking.",
  },
];

async function ManufacturingContent() {
  const cmsPage = await getPublishedCmsPage("manufacturing");

  const sections = cmsPage?.sections?.length
    ? cmsPage.sections
    : [
        {
          id: "approach",
          heading: "Structured Production Control",
          body: "Every manufacturing order tracks planned vs. actual output, raw material consumption, wastage, and operator shift accountability.",
        },
        {
          id: "materials",
          heading: "Paperboard & Consumable Standards",
          body: "Selection of food-contact appropriate paperboard and packaging consumables aligned with product specifications and buyer requirements.",
        },
        {
          id: "quality",
          heading: "Multi-Stage Quality Inspection",
          body: "Incoming raw material inspection, mid-run sampling, and finished-goods release checks prevent defective batches from entering stock.",
        },
        {
          id: "packaging",
          heading: "Packaging & Dispatch Preparation",
          body: "Standardized sleeve counts and reinforced master cartons protect disposable paperware during local and regional transit.",
        },
      ];

  return (
    <div>
      <section className="bg-brand-deep text-white">
        <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:py-18">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Manufacturing Operations
          </p>
          <h1 className="mt-2 max-w-3xl font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            {cmsPage?.title ?? "Precision Paper & Packaging Manufacturing"}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-emerald-100/85">
            {cmsPage?.summary ??
              "From raw paperboard inspection to finished carton dispatch, Packntry runs a traceable, quality-focused manufacturing workflow."}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/quality">
              <Button size="lg" className="gap-2 bg-white text-brand-deep hover:bg-emerald-50">
                <span>Quality &amp; Standards</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/products">
              <Button
                size="lg"
                variant="outline"
                className="border-emerald-400/50 text-white hover:bg-white/10"
              >
                Browse Manufactured Products
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[var(--public-max-width)] space-y-12 px-4 py-12 sm:px-6 lg:py-16">
        <section className="space-y-6">
          <div>
            <h2 className="font-heading text-2xl font-bold text-foreground">
              6-Stage Production Lifecycle
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Connected end-to-end with Packntry Inventory, Quality Control, and Warehouse
              Fulfillment.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {WORKFLOW_STAGES.map((stage) => {
              const Icon = stage.icon;
              return (
                <Card key={stage.step} className="border-border bg-surface">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-light text-brand-primary">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-muted-foreground">
                        STAGE {stage.step}
                      </span>
                    </div>
                    <CardTitle className="mt-2 text-lg">{stage.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {stage.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="font-heading text-2xl font-bold text-foreground">Operational Pillars</h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {sections.map((section) => (
              <Card key={section.id} className="border-border bg-surface">
                <CardHeader>
                  <CardTitle>{section.heading}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">{section.body}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-surface p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-primary">
              <PackageCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-heading text-lg font-bold text-foreground">
                Looking for Bulk or Custom Packaging Supply?
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Share your product size, GSM, and monthly volume requirements with our team.
              </p>
            </div>
          </div>
          <Link href="/business">
            <Button className="gap-2">
              <span>Request Wholesale Quote</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
        </section>
      </div>
    </div>
  );
}

export default function ManufacturingPage() {
  return (
    <PublicLayout>
      <Suspense fallback={<div className="p-12 text-sm text-muted-foreground">Loading...</div>}>
        <ManufacturingContent />
      </Suspense>
    </PublicLayout>
  );
}
