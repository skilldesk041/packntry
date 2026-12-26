import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CustomerProfileClient } from "@/components/customer/CustomerProfileClient";
import { getCustomerProfile } from "@/modules/commerce/customer-portal-service";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "My Profile — Customer Portal",
  robots: { index: false, follow: false },
};

async function ProfileContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Fprofile");
  }

  const data = await getCustomerProfile(session.userId);
  return (
    <CustomerProfileClient
      initial={{
        email: session.email,
        fullName: data?.profile?.fullName ?? session.displayName ?? "",
        phone: data?.profile?.phone ?? "",
        businessName: data?.profile?.businessName ?? "",
        gstin: data?.profile?.gstin ?? "",
        emailNotifications: data?.profile?.emailNotifications ?? true,
        emailVerified: session.emailVerified,
        customerType: data?.profile?.customerType ?? "retail",
      }}
    />
  );
}

export default function CustomerProfilePage() {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading profile...</div>}
    >
      <ProfileContent />
    </Suspense>
  );
}
