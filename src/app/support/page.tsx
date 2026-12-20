import type { Metadata } from "next";
import Link from "next/link";
import { PublicLayout } from "@/components/layout/PublicLayout";

export const metadata: Metadata = {
  title: "Customer Support Portal | PacknTry",
  description:
    "Raise support requests, track orders, request returns or refunds, and resolve delivery disputes with PacknTry.",
};

export default function SupportPortalPage() {
  return (
    <PublicLayout>
      <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            PacknTry Support Desk
          </p>
          <h1 className="font-display text-3xl font-bold text-foreground">
            Customer Support &amp; Order Resolution
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Manage order issues, delivery disputes, return &amp; refund requests, and wholesale
            account enquiries from one centralized support desk.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/contact"
            className="rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary/50"
          >
            <h2 className="font-semibold text-foreground">Raise a Support Ticket</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Submit order issues, damaged goods reports, or billing questions to our support team.
            </p>
          </Link>
          <Link
            href="/track"
            className="rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary/50"
          >
            <h2 className="font-semibold text-foreground">Track Shipment &amp; Delivery</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Verify live shipment milestones, delivery OTP status, and dispatch updates.
            </p>
          </Link>
          <Link
            href="/return-policy"
            className="rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary/50"
          >
            <h2 className="font-semibold text-foreground">Returns &amp; Refund Policy</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Review inspection timelines, credit note eligibility, and refund processing rules.
            </p>
          </Link>
          <Link
            href="/customer"
            className="rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary/50"
          >
            <h2 className="font-semibold text-foreground">Retail Customer Portal</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Sign in to view your orders, invoices, and account notifications.
            </p>
          </Link>
          <Link
            href="/business"
            className="rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary/50"
          >
            <h2 className="font-semibold text-foreground">B2B &amp; Wholesale Support</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Access wholesale quotations, credit terms, and bulk dispatch support.
            </p>
          </Link>
          <Link
            href="/factory/crm/enquiries"
            className="rounded-xl border border-border bg-surface p-5 transition-colors hover:border-primary/50"
          >
            <h2 className="font-semibold text-foreground">Staff Ticket Queue</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Authorized PacknTry staff: manage incoming tickets, escalations, and resolutions.
            </p>
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
