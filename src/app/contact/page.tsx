import { ArrowRight, Building2, Mail, MapPin, PackageSearch, Phone, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { EnquiryForm } from "@/components/public/EnquiryForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getPublishedSiteSettings } from "@/modules/commerce/public-catalogue";

export const metadata: Metadata = {
  title: "Contact Packntry",
  description:
    "Contact Packntry for manufacturing, wholesale quotations, distributor partnerships, or Mera Vyapar software enquiries.",
};

const QUICK_CHANNELS = [
  {
    icon: Building2,
    title: "Bulk & Wholesale Orders",
    description: "Need MOQ pricing, GST invoicing, or custom carton quantities?",
    href: "/business",
    label: "Go to Wholesale Enquiry",
  },
  {
    icon: Users,
    title: "Distributor Partnership",
    description: "Apply to become an authorized regional Packntry distributor.",
    href: "/distributors",
    label: "Apply as Distributor",
  },
  {
    icon: PackageSearch,
    title: "Track Your Order",
    description: "Check live dispatch, shipment, and delivery status using your order code.",
    href: "/track",
    label: "Track Shipment",
  },
];

async function ConfiguredContactInfo() {
  const settings = await getPublishedSiteSettings("company_contact");
  const email = typeof settings?.email === "string" ? settings.email : null;
  const phone = typeof settings?.phone === "string" ? settings.phone : null;
  const address = typeof settings?.address === "string" ? settings.address : null;

  return (
    <Card className="border-border bg-surface">
      <CardHeader>
        <CardTitle>Company Contact Details</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-muted-foreground">
        {!email && !phone && !address ? (
          <p>
            Official telephone, email, and office address details can be published in Super Admin
            site settings. Meanwhile, submit the tracked contact form and our team will respond.
          </p>
        ) : (
          <ul className="space-y-3">
            {email && (
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Email</p>
                  <a
                    href={`mailto:${email}`}
                    className="font-medium text-brand-primary hover:underline"
                  >
                    {email}
                  </a>
                </div>
              </li>
            )}
            {phone && (
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Phone</p>
                  <a
                    href={`tel:${phone}`}
                    className="font-medium text-brand-primary hover:underline"
                  >
                    {phone}
                  </a>
                </div>
              </li>
            )}
            {address && (
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Address</p>
                  <p className="text-foreground">{address}</p>
                </div>
              </li>
            )}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export default function ContactPage() {
  return (
    <PublicLayout>
      <section className="bg-brand-deep text-white">
        <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-12 sm:px-6 lg:py-16">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Contact &amp; Support
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            Contact Packntry
          </h1>
          <p className="mt-3 max-w-2xl text-base text-emerald-100/85">
            Send a general enquiry, request wholesale pricing, or connect with our operations team
            with an instant tracked reference number.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[var(--public-max-width)] space-y-10 px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {QUICK_CHANNELS.map((ch) => {
            const Icon = ch.icon;
            return (
              <Card key={ch.title} className="border-border bg-surface">
                <CardHeader>
                  <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-light text-brand-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-base">{ch.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-muted-foreground">
                  <p>{ch.description}</p>
                  <Link
                    href={ch.href}
                    className="inline-flex items-center gap-1 font-semibold text-brand-primary hover:underline"
                  >
                    <span>{ch.label}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <EnquiryForm
              defaultType="general_contact"
              title="General Contact Form"
              description="All enquiries are validated on the server and persisted in PostgreSQL."
            />
          </div>
          <div className="space-y-6 lg:col-span-4">
            <Suspense fallback={<div className="h-32 animate-pulse rounded bg-muted-surface" />}>
              <ConfiguredContactInfo />
            </Suspense>
            <Card className="border-border bg-surface">
              <CardHeader>
                <CardTitle className="text-base">Mera Vyapar Software Support</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>
                  Mera Vyapar is an independent business management platform hosted separately from
                  Packntry factory operations.
                </p>
                <Link
                  href="/software/mera-vyapar"
                  className="inline-flex items-center gap-1 font-semibold text-brand-primary hover:underline"
                >
                  <span>Explore Mera Vyapar</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
