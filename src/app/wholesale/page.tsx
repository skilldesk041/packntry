import type { Metadata } from "next";
import Link from "next/link";
import { PublicLayout } from "@/components/layout/PublicLayout";

export const metadata: Metadata = {
  title: "Wholesale & Bulk Packaging Supply | PacknTry",
  description:
    "Factory-direct wholesale paper cups, plates, bowls, food trays, and custom packaging with MOQ pricing and GST invoicing.",
};

export default function WholesalePage() {
  return (
    <PublicLayout>
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
        <div className="rounded-2xl bg-[#052E16] px-6 py-10 text-white sm:px-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            B2B &amp; Bulk Supply
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
            Wholesale Packaging for Retailers, Distributors &amp; HoReCa
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-emerald-100">
            Order directly from verified manufacturing lines with quantity-tiered wholesale pricing,
            transparent MOQ policies, and GST-compliant tax invoicing.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/products"
              className="rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
            >
              Browse Wholesale Catalogue
            </Link>
            <Link
              href="/contact"
              className="rounded-lg border border-white/30 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              Request Bulk Quotation
            </Link>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface p-6">
            <h2 className="font-semibold text-foreground">MOQ &amp; Tiered Pricing</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Every wholesale SKU enforces manufacturer-configured minimum order quantities and
              carton/bundle unit conversions.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-6">
            <h2 className="font-semibold text-foreground">Distributor &amp; Business Accounts</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Apply for an approved business or distributor account to unlock wholesale rates and
              approved credit terms.
            </p>
            <Link
              href="/distributors"
              className="mt-3 inline-block text-xs font-semibold text-primary hover:underline"
            >
              Apply for Distributor Partnership →
            </Link>
          </div>
          <div className="rounded-xl border border-border bg-surface p-6">
            <h2 className="font-semibold text-foreground">Scheduled Dispatch &amp; GST</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              All wholesale shipments include HSN/SAC classification, intra-state CGST/SGST or
              inter-state IGST invoices, and shipment tracking.
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
