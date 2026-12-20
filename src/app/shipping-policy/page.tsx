import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout/PublicLayout";

export const metadata: Metadata = {
  title: "Shipping & Delivery Policy | PacknTry",
  description:
    "PacknTry shipping serviceability, dispatch timelines, OTP delivery verification, and COD rules.",
};

export default function ShippingPolicyPage() {
  return (
    <PublicLayout>
      <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
        <h1 className="font-display text-3xl font-bold text-foreground">
          Shipping &amp; Delivery Policy
        </h1>
        <div className="space-y-4 rounded-xl border border-border bg-surface p-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            <strong className="text-foreground">Serviceability &amp; Rates:</strong> Delivery
            availability, estimated transit time, and shipping charges are validated server-side
            against your destination PIN code and package weight prior to order confirmation.
          </p>
          <p>
            <strong className="text-foreground">Multi-Manufacturer Orders:</strong> Orders
            containing items from multiple manufacturers are split into independent fulfillment
            shipments so each facility can dispatch directly.
          </p>
          <p>
            <strong className="text-foreground">Delivery Verification:</strong> Shipments support
            OTP verification and proof-of-delivery capture upon handover. Cash on Delivery (COD) is
            available in eligible service areas subject to order limits.
          </p>
          <p>
            <strong className="text-foreground">Failed Deliveries &amp; RTO:</strong> If delivery
            fails after configured reattempt cycles, the shipment is marked Return to Origin (RTO)
            and routed back to the originating warehouse for inspection.
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
