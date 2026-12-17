import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "SaaS Registration",
  robots: { index: false, follow: false },
};

export default function SaasRegisterPage() {
  return (
    <AuthForm
      mode="register"
      portalBadge="SaaS Management Portal"
      portalTitle="Register for Packntry SaaS Portal"
      subtitle="Create a SaaS account to manage Mera Vyapar subscriptions."
      redirectTo="/saas"
      alternateLink={{ href: "/saas/login", label: "Already have an account? Sign in" }}
      showForgotPassword={false}
    />
  );
}
