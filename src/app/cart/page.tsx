import type { Metadata } from "next";
import { CustomerCartClient } from "@/components/customer/CustomerCartClient";
import { PublicLayout } from "@/components/layout/PublicLayout";

export const metadata: Metadata = {
  title: "Shopping Cart | PacknTry",
  description:
    "Review your selected PacknTry packaging items and proceed to checkout or wholesale enquiry.",
};

export default function CartPage() {
  return (
    <PublicLayout>
      <div className="mx-auto w-full max-w-[var(--public-max-width)] space-y-6 px-4 py-8 sm:px-6 lg:py-10">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            My Shopping Cart
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review your items and quantities before proceeding to secure checkout.
          </p>
        </div>
        <CustomerCartClient />
      </div>
    </PublicLayout>
  );
}
