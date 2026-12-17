import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { EnquiryForm } from "@/components/public/EnquiryForm";

export const metadata: Metadata = {
  title: "Business & Wholesale Enquiries",
  description: "Submit B2B, wholesale, and bulk packaging quotation enquiries to Packntry.",
};

async function BusinessEnquirySection({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ product?: string }>;
}) {
  const sp = await searchParamsPromise;
  return (
    <EnquiryForm
      defaultType={sp.product ? "product_enquiry" : "business_enquiry"}
      defaultProductSlug={sp.product}
      showBusinessFields
      title="Business & Wholesale Enquiry"
      description="Provide your business and quantity requirements. Enquiries are stored in PostgreSQL and assigned a reference number."
    />
  );
}

export default function BusinessPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>;
}) {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-[var(--public-max-width)] space-y-8 px-4 py-12 sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
            B2B &amp; Wholesale
          </p>
          <h1 className="mt-2 text-3xl font-bold text-foreground">
            Business &amp; Wholesale Supply
          </h1>
          <p className="mt-3 max-w-3xl text-base text-muted-foreground">
            Packntry serves retailers, wholesalers, restaurants, cafes, caterers, and event
            businesses. Submit a quotation enquiry below for review by our commercial team.
          </p>
        </div>

        <Suspense
          fallback={<div className="p-6 text-sm text-muted-foreground">Loading form...</div>}
        >
          <BusinessEnquirySection searchParamsPromise={searchParams} />
        </Suspense>
      </div>
    </PublicLayout>
  );
}
