import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "SaaS Management Sign In",
  robots: { index: false, follow: false },
};

export default function SaasLoginPage() {
  return (
    <AuthForm
      mode="login"
      portalBadge="SaaS Management Portal"
      portalTitle="Sign in to Packntry SaaS Portal"
      subtitle="Manage Mera Vyapar subscriptions, workspaces, and billing."
      redirectTo="/saas"
      alternateLink={{ href: "/saas/register", label: "Create SaaS account" }}
    />
  );
}
