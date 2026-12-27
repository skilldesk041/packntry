import { Suspense, type ReactNode } from "react";
import { CustomerCartProvider } from "@/components/customer/CustomerCartContext";
import { CustomerPortalLayout } from "@/components/customer/CustomerPortalLayout";
import { PORTAL_NAVIGATION } from "@/config/navigation";
import { PORTALS } from "@/config/portals";
import { getCustomerShellCounts } from "@/modules/commerce/customer-portal-service";
import { getSession, getUserPortalAccess } from "@/server/auth/guards";

async function CustomerLayoutShell({ children }: { children: ReactNode }) {
  const session = await getSession().catch(() => null);
  const [counts, access] = session
    ? await Promise.all([
        getCustomerShellCounts(session.userId).catch(() => ({
          wishlistCount: 0,
          unreadNotifications: 0,
        })),
        getUserPortalAccess(session.userId).catch(() => null),
      ])
    : [{ wishlistCount: 0, unreadNotifications: 0 }, null];

  return (
    <CustomerCartProvider>
      <CustomerPortalLayout
        portalName={PORTALS.customer.name}
        loginPath="/customer/login"
        authPaths={["/customer/register"]}
        signOutRedirectTo="/customer/login"
        navGroups={PORTAL_NAVIGATION.customer}
        profile={
          session
            ? {
                userId: session.userId,
                email: session.email,
                displayName: session.displayName,
                phone: null,
                customerTier: access?.customerTier ?? null,
                hasFactoryAccess: Boolean(access?.hasFactoryAccess),
                isPlatformAdmin: Boolean(access?.isPlatformAdmin),
              }
            : null
        }
        initialWishlistCount={counts.wishlistCount}
        initialUnreadNotifications={counts.unreadNotifications}
      >
        {children}
      </CustomerPortalLayout>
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
