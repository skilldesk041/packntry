import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CustomerCartClient } from "@/components/customer/CustomerCartClient";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Cart — Customer Portal",
  robots: { index: false, follow: false },
};

async function CustomerCartContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Fcart");
  }
  return <CustomerCartClient />;
}

export default function CustomerCartPage() {
  return (
    <Suspense fallback={<div className="py-8 text-sm text-muted-foreground">Loading cart...</div>}>
      <CustomerCartContent />
    </Suspense>
  );
}
