import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getPublishedCmsPage } from "@/modules/commerce/public-catalogue";

export const metadata: Metadata = {
  title: "Quality Standards",
  description:
    "Packntry quality approach, material selection, inspection, and packaging standards.",
};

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
          body: "Structured incoming, in-process, and finished-product checks to identify defects early.",
        },
        {
          id: "packaging",
          heading: "Packaging Standards",
          body: "Consistent unit counting, protective wrapping, and labeled master cartons for safe transit.",
        },
        {
          id: "certifications",
          heading: "Certifications",
          body: "Verified third-party certifications will be published here only as official documentation is issued.",
        },
      ];

  return (
    <div className="mx-auto max-w-[var(--public-max-width)] space-y-8 px-4 py-12 sm:px-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">Quality</p>
        <h1 className="mt-2 text-3xl font-bold text-foreground">
          {cmsPage?.title ?? "Quality & Standards"}
        </h1>
        <p className="mt-3 max-w-3xl text-base text-muted-foreground">
          {cmsPage?.summary ??
            "Quality control principles guiding Packntry's disposable paper and packaging products."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {sections.map((section) => (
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
