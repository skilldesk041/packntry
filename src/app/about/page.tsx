import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getPublishedCmsPage } from "@/modules/commerce/public-catalogue";

export const metadata: Metadata = {
  title: "About Packntry",
  description:
    "Learn about Packntry's disposable paper product manufacturing division and Mera Vyapar business software division.",
};

async function AboutContent() {
  const cmsPage = await getPublishedCmsPage("about");

  return (
    <div className="mx-auto max-w-[var(--public-max-width)] space-y-8 px-4 py-12 sm:px-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">Company</p>
        <h1 className="mt-2 text-3xl font-bold text-foreground">
          {cmsPage?.title ?? "About Packntry"}
        </h1>
        <p className="mt-3 max-w-3xl text-base text-muted-foreground">
          {cmsPage?.summary ??
            "Packntry operates two independent business divisions: disposable paper and packaging manufacturing for B2B and B2C commerce, and business management software beginning with Mera Vyapar."}
        </p>
      </div>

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
          <Card>
            <CardHeader>
              <CardTitle>Manufacturing &amp; Packaging Focus</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Packntry focuses on disposable paper cups, plates, bowls, glasses, food trays,
                containers, and related packaging products with structured quality and dispatch
                processes.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Software &amp; Technology Focus</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Packntry&apos;s software division builds independent business management and billing
                tools, starting with Mera Vyapar, kept operationally isolated from factory
                manufacturing records.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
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
