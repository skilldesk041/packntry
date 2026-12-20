import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { PublicTrackingLookupClient } from "@/components/factory/LogisticsClients";

export const metadata: Metadata = {
  title: "Track Your Shipment | Packntry",
  description:
    "Verify your Packntry tracking number and security token to view real-time shipment milestones.",
  alternates: { canonical: "/track" },
};

export default function PublicTrackOrderPage() {
  return (
    <Suspense
      fallback={
        <PublicLayout>
          <div className="mx-auto max-w-3xl px-4 py-16 text-center text-xs text-muted-foreground">
            Loading tracking lookup...
          </div>
        </PublicLayout>
      }
    >
      <PublicLayout>
        <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Track Your Shipment</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Enter your tracking number and verification token to check genuine shipment milestones.
          </p>
          <div className="mt-6">
            <PublicTrackingLookupClient />
          </div>
        </section>
      </PublicLayout>
    </Suspense>
  );
}
