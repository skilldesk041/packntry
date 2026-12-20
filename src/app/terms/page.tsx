import { FileText, Package, Scale, ShieldAlert, Truck, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { InlineAlert } from "@/components/feedback/Feedback";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description:
    "Packntry terms and conditions covering enquiries, wholesale MOQ, pricing, GST invoicing, delivery, and Mera Vyapar independence.",
};

const TERMS_SECTIONS = [
  {
    icon: FileText,
    title: "1. Website Scope & Enquiries",
    body: "Submitting a general contact enquiry, wholesale quote request, or distributor application on Packntry does not automatically create a binding supply contract, credit limit, or exclusive territory appointment. Commercial commitments take effect only after explicit written/system confirmation.",
  },
  {
    icon: Package,
    title: "2. Product Specifications & MOQ",
    body: "Retail and wholesale products are subject to published Minimum Order Quantities (MOQ), carton pack multiples, and stock availability. Minor variations in GSM, print shade, or carton dimensions within standard manufacturing tolerances may occur.",
  },
  {
    icon: Wallet,
    title: "3. Pricing, Payments & GST Invoicing",
    body: "All prices displayed are subject to applicable GST rules (CGST/SGST for intra-state or IGST for inter-state supply based on place of supply). Online payments and Cash on Delivery (COD) eligibility depend on order value and PIN code serviceability.",
  },
  {
    icon: Truck,
    title: "4. Dispatch, Delivery & Returns",
    body: "Estimated delivery timelines depend on manufacturing lead times, warehouse allocation, and courier/partner serviceability. Damaged or short-shipped items must be reported promptly with order reference and inspection evidence.",
  },
  {
    icon: Scale,
    title: "5. Independent Mera Vyapar Software",
    body: "Mera Vyapar (available at vyapar.sbci.online) is an independently owned and operated software platform. Its usage, subscriptions, billing data, and terms of service are governed separately from Packntry packaging sales.",
  },
  {
    icon: ShieldAlert,
    title: "6. Account Security & Acceptable Use",
    body: "Users are responsible for safeguarding their login credentials and authenticator devices. Unauthorized scraping, automated abuse, or attempting to access restricted factory, warehouse, or platform administration routes is strictly prohibited.",
  },
];

export default function TermsPage() {
  return (
    <PublicLayout>
      <section className="bg-brand-deep text-white">
        <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-12 sm:px-6 lg:py-16">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Commercial Terms
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            Terms &amp; Conditions
          </h1>
          <p className="mt-3 max-w-2xl text-base text-emerald-100/85">
            Governing guidelines for using the Packntry website, submitting wholesale enquiries, and
            placing packaging orders.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6">
        <InlineAlert variant="warning" title="Draft Terms Notice">
          These terms are a pre-launch operational draft pending final legal and owner review prior
          to commercial production launch.
        </InlineAlert>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {TERMS_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <Card key={sec.title} className="border-border bg-surface">
                <CardHeader>
                  <div className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-light text-brand-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-base">{sec.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted-foreground">{sec.body}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Questions regarding commercial supply terms?{" "}
          <Link href="/contact" className="font-medium text-brand-primary hover:underline">
            Contact our team
          </Link>{" "}
          or review our{" "}
          <Link href="/privacy" className="font-medium text-brand-primary hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </PublicLayout>
  );
}
