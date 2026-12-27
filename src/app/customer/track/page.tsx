import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  CustomerTrackClient,
  type SerializedTrackingResult,
} from "@/components/customer/CustomerTrackClient";
import { getCustomerTrackingData } from "@/modules/commerce/customer-tracking-service";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Track Orders — Customer Portal",
  robots: { index: false, follow: false },
};

function TrackingSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-label="Loading order tracking">
      <div className="space-y-2">
        <div className="h-7 w-40 rounded-md bg-muted-surface" />
        <div className="h-4 w-72 rounded-md bg-muted-surface" />
      </div>
      <div className="flex gap-2">
        <div className="h-10 flex-1 rounded-xl bg-muted-surface" />
        <div className="h-10 w-24 rounded-xl bg-muted-surface" />
      </div>
      <div className="flex gap-2">
        <div className="h-8 w-24 rounded-full bg-muted-surface" />
        <div className="h-8 w-24 rounded-full bg-muted-surface" />
        <div className="h-8 w-24 rounded-full bg-muted-surface" />
      </div>
      <div className="h-56 rounded-2xl bg-muted-surface" />
      <div className="h-56 rounded-2xl bg-muted-surface" />
    </div>
  );
}

async function CustomerTrackContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Ftrack");
  }

  const data = await getCustomerTrackingData(session.userId, session.email, {
    tab: "all",
    paymentStatus: "all",
    page: 1,
    pageSize: 10,
  });

  const serialized: SerializedTrackingResult = {
    ...data,
    lastSyncedAt: data.lastSyncedAt.toISOString(),
    items: data.items.map((o) => ({
      ...o,
      createdAt: o.createdAt.toISOString(),
      updatedAt: o.updatedAt.toISOString(),
      shipments: o.shipments.map((s) => ({
        ...s,
        pickedUpAt: s.pickedUpAt ? s.pickedUpAt.toISOString() : null,
        deliveredAt: s.deliveredAt ? s.deliveredAt.toISOString() : null,
      })),
      events: o.events.map((e) => ({
        ...e,
        timestamp: e.timestamp.toISOString(),
      })),
    })),
  };

  return <CustomerTrackClient initialData={serialized} />;
}

export default function CustomerTrackPage() {
  return (
    <Suspense fallback={<TrackingSkeleton />}>
      <CustomerTrackContent />
    </Suspense>
  );
}
