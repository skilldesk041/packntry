import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getPublishedCmsPage } from "@/modules/commerce/public-catalogue";

export const metadata: Metadata = {
  title: "Manufacturing",
  description:
    "Overview of Packntry's disposable paper product manufacturing approach, materials, quality checks, and packaging.",
};

async function ManufacturingContent() {
  const cmsPage = await getPublishedCmsPage("manufacturing");

  const sections = cmsPage?.sections?.length
    ? cmsPage.sections
    : [
        {
          id: "approach",
          heading: "Manufacturing Approach",
          body: "Structured production workflows for disposable paper products with batch traceability and material accountability.",
        },
        {
          id: "materials",
          heading: "Materials",
          body: "Selection of food-contact appropriate paperboard and packaging materials aligned with product specifications.",
        },
        {
          id: "quality",
          heading: "Quality Inspection",
          body: "Incoming material checks, in-process monitoring, and finished-goods inspection prior to dispatch.",
        },
        {
          id: "packaging",
          heading: "Packaging & Dispatch Preparation",
          body: "Protective carton packaging and documented dispatch preparation for wholesale and retail orders.",
        },
      ];

  return (
    <div className="mx-auto max-w-[var(--public-max-width)] space-y-8 px-4 py-12 sm:px-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
          Operations
        </p>
        <h1 className="mt-2 text-3xl font-bold text-foreground">
          {cmsPage?.title ?? "Manufacturing Overview"}
        </h1>
        <p className="mt-3 max-w-3xl text-base text-muted-foreground">
          {cmsPage?.summary ??
            "Packntry's manufacturing division focuses on consistent disposable paper and packaging production."}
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

export default function ManufacturingPage() {
  return (
    <PublicLayout>
      <Suspense fallback={<div className="p-12 text-sm text-muted-foreground">Loading...</div>}>
        <ManufacturingContent />
      </Suspense>
    </PublicLayout>
  );
}
