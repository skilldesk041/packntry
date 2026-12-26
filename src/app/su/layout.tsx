import { Suspense, type ReactNode } from "react";
import { PersistentPortalFrame } from "@/components/layout/PersistentPortalFrame";
import { PORTAL_NAVIGATION } from "@/config/navigation";
import { PORTALS } from "@/config/portals";
import { getSession, getUserPortalAccess } from "@/server/auth/guards";

async function SuperAdminLayoutShell({ children }: { children: ReactNode }) {
  const session = await getSession().catch(() => null);
  const isAuthorized =
    session?.status === "active" && session.emailVerified
      ? await getUserPortalAccess(session.userId)
          .then((a) => a.isPlatformAdmin)
          .catch(() => false)
      : false;

  return (
    <PersistentPortalFrame
      portalName={PORTALS.su.name}
      portalHref="/su"
      loginPath="/su/login"
      signOutRedirectTo="/su/login"
      navGroups={PORTAL_NAVIGATION.su}
      userEmail={isAuthorized ? session?.email : undefined}
      hideChromeWhenUnauthorized={true}
      isAuthorized={isAuthorized}
    >
      {children}
    </PersistentPortalFrame>
  );
}

export default function SuperAdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background">{children}</div>}>
      <SuperAdminLayoutShell>{children}</SuperAdminLayoutShell>
    </Suspense>
  );
}
