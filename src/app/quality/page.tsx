import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardList,
  Microscope,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getPublishedCmsPage } from "@/modules/commerce/public-catalogue";

export const metadata: Metadata = {
  title: "Quality Standards",
  description:
    "Packntry quality control checkpoints, material verification, packaging standards, and batch traceability.",
};

const CHECKPOINTS = [
  {
    stage: "Incoming Material QC",
    checks: "Paperboard GSM verification, moisture check, roll integrity, food-safe ink inspection",
    gate: "Goods Receipt acceptance before inventory posting",
  },
  {
    stage: "In-Process Production QC",
    checks: "Cup seam sealing, rim curling, plate rigidity, print alignment, weight consistency",
    gate: "Shift operator & QC supervisor batch sign-off",
  },
  {
    stage: "Finished Goods Release",
    checks: "Sample leak test, unit count accuracy, sleeve hygiene, carton label & batch code",
    gate: "Approved stock moved from QC hold to sellable warehouse bin",
  },
  {
    stage: "Dispatch Verification",
    checks: "Order item match, carton condition, moisture-safe sealing, manifest sign-off",
    gate: "Warehouse handover to delivery partner",
  },
];

async function QualityContent() {
  const cmsPage = await getPublishedCmsPage("quality");

  const sections = cmsPage?.sections?.length
    ? cmsPage.sections
    : [
        {
          id: "selection",
          heading: "Material Selection",
          body: "Raw paperboard and packaging consumables are reviewed against product specifications before entering production.",
        },
        {
          id: "inspection",
          heading: "Inspection Approach",
          body: "Structured incoming, in-process, and finished-product checks identify defects early and quarantine non-conforming stock.",
        },
        {
          id: "packaging",
          heading: "Packaging Standards",
          body: "Consistent unit counting, protective wrapping, and clearly labeled master cartons for safe transit.",
        },
        {
          id: "certifications",
          heading: "Certifications & Compliance",
          body: "Verified third-party certifications and test reports are published here only when official documentation is issued.",
        },
      ];

  return (
    <div>
      <section className="bg-brand-deep text-white">
        <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-14 sm:px-6 lg:py-18">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Quality Assurance
          </p>
          <h1 className="mt-2 max-w-3xl font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            {cmsPage?.title ?? "Quality & Inspection Standards"}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-emerald-100/85">
            {cmsPage?.summary ??
              "Every Packntry batch passes structured raw-material, in-process, and finished-goods quality gates before reaching your doorstep."}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[var(--public-max-width)] space-y-12 px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {sections.map((section, idx) => {
            const icons = [Microscope, ClipboardList, PackageCheck, Award];
            const Icon = icons[idx % icons.length];
            return (
              <Card key={section.id} className="border-border bg-surface">
                <CardHeader>
                  <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-light text-brand-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <CardTitle>{section.heading}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">{section.body}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <section className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="border-b border-border px-6 py-5">
            <div className="flex items-center gap-2 text-brand-primary">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-heading text-xl font-bold text-foreground">
                4-Gate Quality Verification Matrix
              </h2>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Each stage requires explicit verification before stock progresses to the next step.
            </p>
          </div>
          <div className="divide-y divide-border">
            {CHECKPOINTS.map((cp) => (
              <div key={cp.stage} className="grid grid-cols-1 gap-3 px-6 py-4 md:grid-cols-12">
                <div className="flex items-center gap-2 font-semibold text-foreground md:col-span-3">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-brand-primary"
                    aria-hidden="true"
                  />
                  <span>{cp.stage}</span>
                </div>
                <p className="text-sm text-muted-foreground md:col-span-5">{cp.checks}</p>
                <p className="text-xs font-medium text-brand-primary md:col-span-4 md:text-right">
                  {cp.gate}
                </p>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-6">
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">
              Need product specifications or sample dispatch?
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Contact our quality &amp; wholesale team with your SKU or application details.
            </p>
          </div>
          <Link href="/contact">
            <Button className="gap-2">
              <span>Contact Quality Team</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function QualityPage() {
  return (
    <PublicLayout>
      <Suspense fallback={<div className="p-12 text-sm text-muted-foreground">Loading...</div>}>
        <QualityContent />
      </Suspense>
    </PublicLayout>
  );
}
