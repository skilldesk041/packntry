import type { Metadata } from "next";
import { ProtectedPortalShell } from "@/components/auth/ProtectedPortalShell";
import { PORTALS } from "@/config/portals";

export const metadata: Metadata = {
  title: PORTALS.saas.name,
  robots: { index: false, follow: false },
};

export default function SaasPortalPage() {
  return (
    <ProtectedPortalShell
      portalName={PORTALS.saas.name}
      portalRoute="/saas"
      loginRoute="/saas/login"
    />
  );
}
