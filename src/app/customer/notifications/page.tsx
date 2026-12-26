import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CustomerNotificationsClient } from "@/components/customer/CustomerNotificationsClient";
import { getCustomerNotifications } from "@/modules/commerce/customer-portal-service";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Notifications — Customer Portal",
  robots: { index: false, follow: false },
};

async function NotificationsContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Fnotifications");
  }
  const list = await getCustomerNotifications(session.userId);
  return (
    <CustomerNotificationsClient
      initial={list.map((n) => ({
        ...n,
        createdAt: n.createdAt.toISOString(),
      }))}
    />
  );
}

export default function CustomerNotificationsPage() {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading notifications...</div>}
    >
      <NotificationsContent />
    </Suspense>
  );
}
