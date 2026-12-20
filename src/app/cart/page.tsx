import type { Metadata } from "next";
import Link from "next/link";
import { PublicLayout } from "@/components/layout/PublicLayout";

export const metadata: Metadata = {
  title: "Shopping Cart | PacknTry",
  description:
    "Review your selected PacknTry packaging items and proceed to checkout or wholesale enquiry.",
};

export default function CartPage() {
  return (
    <PublicLayout>
      <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
        <h1 className="font-display text-3xl font-bold text-foreground">Shopping Cart</h1>
        <div className="rounded-xl border border-border bg-surface p-8 text-center space-y-4">
          <p className="text-sm text-muted-foreground">
            Browse our published retail and wholesale packaging catalogue to add products or request
            a bulk quotation.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/products"
              className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary/90"
            >
              Browse Products
            </Link>
            <Link
              href="/checkout"
              className="rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted/40"
            >
              Proceed to Checkout
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
