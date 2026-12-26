import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CustomerSupportClient } from "@/components/customer/CustomerSupportClient";
import { getCustomerSupportTickets } from "@/modules/commerce/customer-portal-service";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Support Tickets — Customer Portal",
  robots: { index: false, follow: false },
};

async function SupportContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Fsupport");
  }

  const tickets = await getCustomerSupportTickets(session.userId);
  return (
    <CustomerSupportClient
      initialTickets={tickets.map((t) => ({
        id: t.id,
        ticketNumber: t.ticketNumber,
        subject: t.subject,
        category: t.category,
        priority: t.priority,
        status: t.status,
        createdAt: t.createdAt.toISOString(),
        messages: t.messages.map((m) => ({
          id: m.id,
          senderRole: m.senderRole,
          body: m.body,
          createdAt: m.createdAt.toISOString(),
        })),
      }))}
    />
  );
}

export default function CustomerSupportPage() {
  return (
    <Suspense
      fallback={
        <div className="py-8 text-sm text-muted-foreground">Loading support tickets...</div>
      }
    >
      <SupportContent />
    </Suspense>
  );
}
