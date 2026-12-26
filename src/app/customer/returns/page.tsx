import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CustomerReturnsClient } from "@/components/customer/CustomerReturnsClient";
import {
  getCustomerOrdersList,
  getCustomerReturns,
} from "@/modules/commerce/customer-portal-service";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Returns & Refunds — Customer Portal",
  robots: { index: false, follow: false },
};

async function ReturnsContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Freturns");
  }

  const [returns, orders] = await Promise.all([
    getCustomerReturns(session.userId),
    getCustomerOrdersList(session.userId, session.email),
  ]);

  const eligibleOrders = orders
    .filter((o) => o.source === "marketplace" && o.status === "delivered")
    .map((o) => ({ id: o.id, orderNumber: o.orderNumber, totalAmount: o.totalAmount }));

  return (
    <CustomerReturnsClient
      initialReturns={returns.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      }))}
      eligibleOrders={eligibleOrders}
    />
  );
}

export default function CustomerReturnsPage() {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading returns...</div>}
    >
      <ReturnsContent />
    </Suspense>
  );
}
