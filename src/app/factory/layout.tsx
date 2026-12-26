import { Suspense, type ReactNode } from "react";
import { PersistentPortalFrame } from "@/components/layout/PersistentPortalFrame";
import { PORTAL_NAVIGATION } from "@/config/navigation";
import { PORTALS } from "@/config/portals";
import { getFactoryContext } from "@/modules/manufacturing/factory-context";
import { getSession } from "@/server/auth/guards";

async function FactoryLayoutShell({ children }: { children: ReactNode }) {
  const session = await getSession().catch(() => null);
  const factoryCtx =
    session?.status === "active" && session.emailVerified
      ? await getFactoryContext().catch(() => null)
      : null;

  return (
    <PersistentPortalFrame
      portalName={PORTALS.factory.name}
      portalHref="/factory"
      loginPath="/factory/login"
      signOutRedirectTo="/factory/login"
      navGroups={PORTAL_NAVIGATION.factory}
      userEmail={factoryCtx ? session?.email : undefined}
      hideChromeWhenUnauthorized={true}
      isAuthorized={Boolean(factoryCtx)}
    >
      {children}
    </PersistentPortalFrame>
  );
}

export default function FactoryRootLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background">{children}</div>}>
      <FactoryLayoutShell>{children}</FactoryLayoutShell>
    </Suspense>
  );
}
