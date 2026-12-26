import { Suspense, type ReactNode } from "react";
import { CustomerCartProvider } from "@/components/customer/CustomerCartContext";
import { PersistentPortalFrame } from "@/components/layout/PersistentPortalFrame";
import { PORTAL_NAVIGATION } from "@/config/navigation";
import { PORTALS } from "@/config/portals";
import { getSession } from "@/server/auth/guards";

async function CustomerLayoutShell({ children }: { children: ReactNode }) {
  const session = await getSession().catch(() => null);
  return (
    <CustomerCartProvider>
      <PersistentPortalFrame
        portalName={PORTALS.customer.name}
        portalHref="/customer"
        loginPath="/customer/login"
        authPaths={["/customer/register"]}
        signOutRedirectTo="/customer/login"
        navGroups={PORTAL_NAVIGATION.customer}
        userEmail={session?.email}
      >
        {children}
      </PersistentPortalFrame>
    </CustomerCartProvider>
  );
}

export default function CustomerRootLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background">{children}</div>}>
      <CustomerLayoutShell>{children}</CustomerLayoutShell>
    </Suspense>
  );
}
