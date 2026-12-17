import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Factory Portal Sign In",
  robots: { index: false, follow: false },
};

export default function FactoryLoginPage() {
  return (
    <AuthForm
      mode="login"
      portalBadge="Factory & Owner Portal"
      portalTitle="Sign in to Factory Portal"
      subtitle="Authorized factory owners and invited employees only."
      redirectTo="/factory"
    />
  );
}
