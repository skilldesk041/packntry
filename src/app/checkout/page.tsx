import type { Metadata } from "next";
import Link from "next/link";
import { PublicLayout } from "@/components/layout/PublicLayout";

export const metadata: Metadata = {
  title: "Checkout | PacknTry",
  description:
    "Complete your PacknTry retail or wholesale order with server-side GST and shipping validation.",
};

export default function CheckoutPage() {
  return (
    <PublicLayout>
      <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
        <h1 className="font-display text-3xl font-bold text-foreground">Checkout</h1>
        <div className="rounded-xl border border-border bg-surface p-6 space-y-4">
          <p className="text-sm text-muted-foreground">
            Sign in to your Retail Customer or Approved Business account to complete checkout with
            server-side inventory reservation, GST calculation, PIN-code shipping validation, and
            Razorpay / COD payment options.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/customer/login"
              className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white"
            >
              Customer Login
            </Link>
            <Link
              href="/business"
              className="rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-foreground"
            >
              Business Portal
            </Link>
            <Link
              href="/contact"
              className="rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-foreground"
            >
              Submit Bulk Order Enquiry
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
