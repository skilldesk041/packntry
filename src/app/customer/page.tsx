import type { Metadata } from "next";
import { ProtectedPortalShell } from "@/components/auth/ProtectedPortalShell";
import { PORTALS } from "@/config/portals";

export const metadata: Metadata = {
  title: PORTALS.customer.name,
  robots: { index: false, follow: false },
};

export default function CustomerPortalPage() {
  return (
    <ProtectedPortalShell
      portalName={PORTALS.customer.name}
      portalRoute="/customer"
      loginRoute="/customer/login"
    />
  );
}
