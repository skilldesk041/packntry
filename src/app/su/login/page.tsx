import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Super Admin Sign In",
  robots: { index: false, follow: false },
};

export default function SuperAdminLoginPage() {
  return (
    <AuthForm
      mode="login"
      portalBadge="Super Admin Portal"
      portalTitle="Packntry Platform Administration"
      subtitle="Restricted administrator access. TOTP MFA is required."
      redirectTo="/su"
    />
  );
}
