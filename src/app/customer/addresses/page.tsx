import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CustomerAddressesClient } from "@/components/customer/CustomerAddressesClient";
import { getCustomerSavedAddresses } from "@/modules/commerce/customer-portal-service";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Saved Addresses — Customer Portal",
  robots: { index: false, follow: false },
};

async function AddressesContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Faddresses");
  }
  const addresses = await getCustomerSavedAddresses(session.userId);
  return <CustomerAddressesClient initialAddresses={addresses} />;
}

export default function CustomerAddressesPage() {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading addresses...</div>}
    >
      <AddressesContent />
    </Suspense>
  );
}
