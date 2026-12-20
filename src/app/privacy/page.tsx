import { Database, Lock, ShieldCheck, UserCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { InlineAlert } from "@/components/feedback/Feedback";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Packntry privacy policy covering enquiry data collection, authentication sessions, domain isolation, and user rights.",
};

const POLICY_SECTIONS = [
  {
    icon: UserCheck,
    title: "1. Information We Collect",
    points: [
      "Contact, wholesale, and distributor enquiry details you voluntarily submit (name, email, phone number, business name, GSTIN if provided, and message).",
      "Account registration information (name, email address, and verification status) when creating a Customer, Factory, or SaaS portal login.",
      "Order, shipping address, and delivery tracking records required to fulfill packaging purchases.",
    ],
  },
  {
    icon: Database,
    title: "2. How We Use Information",
    points: [
      "To respond to product enquiries, prepare wholesale quotations, and process packaging orders.",
      "To verify shipping serviceability, coordinate warehouse dispatch, and provide shipment tracking updates.",
      "To maintain accounting, GST invoicing, and statutory audit trails where transactions occur.",
    ],
  },
  {
    icon: Lock,
    title: "3. Authentication, Cookies & Security",
    points: [
      "Portal sessions use signed HttpOnly cookies to protect against cross-site scripting and unauthorized session access.",
      "Client-side authentication supports Firebase Authentication (Email/Password & Google Sign-In) paired with server-side session validation.",
      "Passwords and cryptographic secrets are never stored in plaintext or exposed in public client bundles.",
    ],
  },
  {
    icon: ShieldCheck,
    title: "4. Strict Platform & Mera Vyapar Isolation",
    points: [
      "Packntry manufacturing and commerce data is strictly isolated from independent Mera Vyapar SaaS customer records.",
      "Packntry does not automatically transfer your credentials, personal data, or business records to Mera Vyapar (vyapar.sbci.online).",
      "We do not sell personal data to third-party data brokers or advertisers.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <PublicLayout>
      <section className="bg-brand-deep text-white">
        <div className="mx-auto max-w-[var(--public-max-width)] px-4 py-12 sm:px-6 lg:py-16">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Legal &amp; Trust
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-3 max-w-2xl text-base text-emerald-100/85">
            How Packntry collects, protects, and processes information across our public website and
            commerce portals.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6">
        <InlineAlert variant="warning" title="Draft Policy Notice">
          This policy is a pre-launch operational draft pending final legal and owner sign-off prior
          to commercial production rollout.
        </InlineAlert>

        <div className="grid grid-cols-1 gap-6">
          {POLICY_SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <Card key={section.title} className="border-border bg-surface">
                <CardHeader>
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-light text-brand-primary">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <CardTitle className="text-lg">{section.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                    {section.points.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card className="border-border bg-surface">
          <CardHeader>
            <CardTitle className="text-lg">5. Data Retention &amp; Contact Requests</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              Transactional invoices, tax records, and security audit logs are retained in
              accordance with applicable commercial and accounting requirements. For privacy
              questions or account data requests, please reach out via our{" "}
              <Link href="/contact" className="font-medium text-brand-primary hover:underline">
                Contact Page
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}
