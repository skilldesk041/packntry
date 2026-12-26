import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CustomerCheckoutClient } from "@/components/customer/CustomerCheckoutClient";
import { getSession } from "@/server/auth/guards";
import { getRazorpayPublicSummary } from "@/server/payments/razorpay-config";

export const metadata: Metadata = {
  title: "Checkout — Customer Portal",
  robots: { index: false, follow: false },
};

async function CustomerCheckoutContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Fcheckout");
  }

  const rzp = await getRazorpayPublicSummary();

  return (
    <CustomerCheckoutClient
      defaultName={session.displayName ?? ""}
      userEmail={session.email}
      razorpayReady={rzp.enabled && rzp.configured}
      razorpayMode={rzp.mode}
    />
  );
}

export default function CustomerCheckoutPage() {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading checkout...</div>}
    >
      <CustomerCheckoutContent />
    </Suspense>
  );
}
