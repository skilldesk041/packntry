import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PortalLayout } from "@/components/layout/PortalLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { PORTAL_NAVIGATION } from "@/config/navigation";
import type { PortalId } from "@/config/portals";
import {
  getSession,
  requirePlatformAdministrator,
  requireSuperAdminWithMfa,
} from "@/server/auth/guards";

interface ProtectedPortalShellProps {
  portalId?: PortalId;
  portalName: string;
  portalRoute: string;
  loginRoute: string;
  requireAdmin?: boolean;
  requireMfa?: boolean;
  children?: React.ReactNode;
}

function inferPortalId(route: string): PortalId {
  if (route.startsWith("/customer")) return "customer";
  if (route.startsWith("/factory")) return "factory";
  if (route.startsWith("/saas")) return "saas";
  if (route.startsWith("/su")) return "su";
  return "public";
}

async function ProtectedPortalContent({
  portalId,
  portalName,
  portalRoute,
  loginRoute,
  requireAdmin = false,
  requireMfa = false,
  children,
}: ProtectedPortalShellProps) {
  const session = await getSession();
  if (!session) {
    redirect(loginRoute);
  }

  if (session.status !== "active" || !session.emailVerified) {
    redirect(`/auth/verify-email?next=${encodeURIComponent(portalRoute)}`);
  }

  if (requireMfa) {
    try {
      await requireSuperAdminWithMfa();
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : "";
      const reason =
        msg.includes("mfa") || msg.includes("two-factor") || msg.includes("authenticator")
          ? "mfa_required"
          : "not_super_admin";
      redirect(`/auth/access-denied?portal=su&reason=${reason}`);
    }
  } else if (requireAdmin) {
    try {
      await requirePlatformAdministrator();
    } catch {
      redirect("/auth/access-denied?portal=su&reason=not_super_admin");
    }
  }

  const resolvedId = portalId ?? inferPortalId(portalRoute);

  return (
    <PortalLayout
      portalName={portalName}
      pageTitle="Overview"
      breadcrumbs={[{ label: portalName }, { label: "Overview" }]}
      navGroups={PORTAL_NAVIGATION[resolvedId]}
      userEmail={session.email}
      signOutRedirectTo={loginRoute}
    >
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{portalName}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              Authenticated as <span className="font-medium text-foreground">{session.email}</span>
            </p>
            <p>
              Phase 04 layout and design system active. Business modules for this portal are
              scheduled for upcoming phases.
            </p>
          </CardContent>
        </Card>
        {children}
      </div>
    </PortalLayout>
  );
}

export function ProtectedPortalShell(props: ProtectedPortalShellProps) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-background text-sm text-muted-foreground">
          Verifying session...
        </main>
      }
    >
      <ProtectedPortalContent {...props} />
    </Suspense>
  );
}
