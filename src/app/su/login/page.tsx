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
      subtitle="Sign in with your admin ID, password, secret PIN, and authenticator."
      redirectTo="/su"
      showForgotPassword={false}
    />
  );
}
