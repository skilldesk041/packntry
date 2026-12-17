import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { EnquiryForm } from "@/components/public/EnquiryForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getPublishedSiteSettings } from "@/modules/commerce/public-catalogue";

export const metadata: Metadata = {
  title: "Contact Packntry",
  description: "Contact Packntry for manufacturing, wholesale, or Mera Vyapar software enquiries.",
};

async function ConfiguredContactInfo() {
  const settings = await getPublishedSiteSettings("company_contact");
  const email = typeof settings?.email === "string" ? settings.email : null;
  const phone = typeof settings?.phone === "string" ? settings.phone : null;
  const address = typeof settings?.address === "string" ? settings.address : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Company Contact Details</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-muted-foreground">
        {!email && !phone && !address ? (
          <p>
            Official telephone, email, and office address details have not yet been published in
            site settings. Please use the contact form to reach Packntry.
          </p>
        ) : (
          <>
            {email && (
              <p>
                Email:{" "}
                <a
                  href={`mailto:${email}`}
                  className="font-medium text-brand-primary hover:underline"
                >
                  {email}
                </a>
              </p>
            )}
            {phone && (
              <p>
                Phone:{" "}
                <a href={`tel:${phone}`} className="font-medium text-brand-primary hover:underline">
                  {phone}
                </a>
              </p>
            )}
            {address && <p>Address: {address}</p>}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function ContactPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-[var(--public-max-width)] space-y-8 px-4 py-12 sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
            Contact
          </p>
          <h1 className="mt-2 text-3xl font-bold text-foreground">Contact Packntry</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Send a general enquiry and receive a tracked reference number.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <EnquiryForm
              defaultType="general_contact"
              title="General Contact Form"
              description="All enquiries are validated on the server and persisted in PostgreSQL."
            />
          </div>
          <div className="lg:col-span-4">
            <Suspense fallback={<div className="h-32 animate-pulse rounded bg-muted-surface" />}>
              <ConfiguredContactInfo />
            </Suspense>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
