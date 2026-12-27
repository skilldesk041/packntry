import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { CustomerOrderDetailClient } from "@/components/customer/CustomerOrderDetailClient";
import { getCustomerOrderDetail } from "@/modules/commerce/customer-orders-service";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Order Details — Customer Portal",
  robots: { index: false, follow: false },
};

async function OrderDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ print?: string }>;
}) {
  const [{ orderId }, query] = await Promise.all([params, searchParams]);
  const autoPrint = query.print === "1";

  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect(`/auth/verify-email?next=${encodeURIComponent(`/customer/orders/${orderId}`)}`);
  }

  const detail = await getCustomerOrderDetail(session.userId, session.email, orderId);
  if (!detail) notFound();

  return <CustomerOrderDetailClient initialOrder={detail} autoPrint={autoPrint} />;
}

export default function CustomerOrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ print?: string }>;
}) {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading order details...</div>}
    >
      <OrderDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
