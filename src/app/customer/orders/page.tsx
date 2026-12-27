import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CustomerOrdersClient } from "@/components/customer/CustomerOrdersClient";
import { getCustomerOrdersEnriched } from "@/modules/commerce/customer-orders-service";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "My Orders — Customer Portal",
  robots: { index: false, follow: false },
};

function OrdersSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-44 animate-pulse rounded-lg bg-muted-surface" />
      <div className="h-10 w-full animate-pulse rounded-xl bg-muted-surface" />
      <div className="flex gap-2 overflow-hidden">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-9 w-28 shrink-0 animate-pulse rounded-lg bg-muted-surface" />
        ))}
      </div>
      {[1, 2].map((i) => (
        <div
          key={i}
          className="h-52 w-full animate-pulse rounded-2xl border border-border bg-surface p-5"
        />
      ))}
    </div>
  );
}

async function CustomerOrdersContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Forders");
  }

  const data = await getCustomerOrdersEnriched(session.userId, session.email);

  return <CustomerOrdersClient initialOrders={data.orders} initialCounts={data.counts} />;
}

export default function CustomerOrdersPage() {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <CustomerOrdersContent />
    </Suspense>
  );
}
