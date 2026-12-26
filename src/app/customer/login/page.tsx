import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Customer Sign In",
  robots: { index: false, follow: false },
};

export default function CustomerLoginPage() {
  return (
    <AuthForm
      mode="login"
      portalBadge="Customer Portal"
      portalTitle="Sign in to Packntry Customer Portal"
      subtitle="Sign in to browse products, manage your cart, track orders, and access wholesale quotes."
      redirectTo="/"
      portalScope="customer"
      alternateLink={{ href: "/customer/register", label: "Create customer account" }}
    />
  );
}
