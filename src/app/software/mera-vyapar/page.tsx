import type { Metadata } from "next";
import Link from "next/link";
import { InlineAlert } from "@/components/feedback/Feedback";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { EnquiryForm } from "@/components/public/EnquiryForm";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Mera Vyapar — Business Billing & ERP",
  description:
    "Mera Vyapar is Packntry's independent business billing and ERP software product for Indian businesses.",
};

const PRODUCT_AREAS = [
  { title: "Billing & Invoicing", desc: "Structured GST-ready billing and invoice workflows." },
  { title: "Inventory Management", desc: "Stock tracking, adjustments, and item management." },
  { title: "Customer Management", desc: "Customer accounts, balances, and transaction history." },
  { title: "Expense Management", desc: "Operational expense recording and categorization." },
  { title: "Accounting", desc: "Double-entry accounting and financial ledger foundations." },
  { title: "Business Reporting", desc: "Operational summaries and financial reporting." },
];

export default function MeraVyaparPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-[var(--public-max-width)] space-y-12 px-4 py-12 sm:px-6">
        <section className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
            Packntry Software Product
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Mera Vyapar — Business Billing &amp; ERP
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
            Mera Vyapar is Packntry&apos;s independent business management and billing ERP software.
            Each customer workspace is strictly isolated from Packntry&apos;s manufacturing ERP.
          </p>
          <InlineAlert variant="info" title="Subscription Activation Notice">
            Self-serve SaaS subscription plans and checkout belong to Phase 16. Submit an interest
            enquiry below or sign in to the SaaS Management Portal.
          </InlineAlert>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/saas/register">
              <Button>Register SaaS Account</Button>
            </Link>
            <Link href="/saas/login">
              <Button variant="outline">SaaS Portal Sign In</Button>
            </Link>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold text-foreground">Planned &amp; Target Product Areas</h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PRODUCT_AREAS.map((area) => (
              <Card key={area.title}>
                <CardHeader>
                  <CardTitle>{area.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{area.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section>
          <EnquiryForm
            defaultType="general_contact"
            title="Mera Vyapar Product Enquiry"
            description="Request information or early updates about Mera Vyapar."
          />
        </section>
      </div>
    </PublicLayout>
  );
}
