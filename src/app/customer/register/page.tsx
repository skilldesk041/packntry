import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Customer Registration",
  robots: { index: false, follow: false },
};

export default function CustomerRegisterPage() {
  return (
    <AuthForm
      mode="register"
      portalBadge="Customer Portal"
      portalTitle="Register for Packntry Customer Portal"
      subtitle="Create a customer account to shop packaging products, save addresses, and track orders."
      redirectTo="/"
      portalScope="customer"
      alternateLink={{ href: "/customer/login", label: "Already have an account? Sign in" }}
      showForgotPassword={false}
    />
  );
}
