import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout/PublicLayout";

export const metadata: Metadata = {
  title: "Return & Refund Policy | PacknTry",
  description: "PacknTry return inspection, credit note, and refund processing policy.",
};

export default function ReturnPolicyPage() {
  return (
    <PublicLayout>
      <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
        <h1 className="font-display text-3xl font-bold text-foreground">
          Return &amp; Refund Policy
        </h1>
        <div className="space-y-4 rounded-xl border border-border bg-surface p-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            <strong className="text-foreground">Return Requests &amp; Inspection:</strong> Customers
            may request returns for damaged, defective, or incorrect items. Returned goods are
            received into warehouse quarantine and must pass physical inspection before restocking
            or write-off.
          </p>
          <p>
            <strong className="text-foreground">Refund Limits &amp; Processing:</strong> Approved
            refunds are strictly bounded by the original captured payment minus any prior refunds
            and are issued via the original payment method or authorized bank transfer alongside a
            GST credit note where applicable.
          </p>
          <p>
            <strong className="text-foreground">Order Cancellations:</strong> Orders cancelled prior
            to dispatch release reserved inventory immediately without deducting physical stock.
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
