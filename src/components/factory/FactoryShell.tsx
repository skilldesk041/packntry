import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { PortalLayout } from "@/components/layout/PortalLayout";
import type { BreadcrumbItem } from "@/components/navigation/Navigation";
import { PORTAL_NAVIGATION } from "@/config/navigation";
import { PORTALS } from "@/config/portals";
import { getFactoryContext, type FactoryContext } from "@/modules/manufacturing/factory-context";
import type { PermissionCode } from "@/server/auth/constants";
import { getSession } from "@/server/auth/guards";

interface FactoryShellProps {
  pageTitle: string;
  breadcrumbs?: BreadcrumbItem[];
  requiredPermission?: PermissionCode;
  children: (ctx: FactoryContext) => ReactNode;
}

async function FactoryGate({
  pageTitle,
  breadcrumbs,
  requiredPermission,
  children,
}: FactoryShellProps) {
  const session = await getSession();
  if (!session) {
    redirect("/factory/login");
  }
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Ffactory");
  }

  const ctx = await getFactoryContext();
  if (!ctx) {
    redirect("/auth/access-denied?portal=factory&reason=no_factory_membership");
  }
  if (requiredPermission && !ctx.permissions.has(requiredPermission)) {
    redirect(
      `/auth/access-denied?portal=factory&reason=missing_permission&perm=${encodeURIComponent(requiredPermission)}`
    );
  }

  return (
    <PortalLayout
      portalName={ctx.organizationName || PORTALS.factory.name}
      pageTitle={pageTitle}
      breadcrumbs={breadcrumbs ?? [{ label: "Factory", href: "/factory" }, { label: pageTitle }]}
      navGroups={PORTAL_NAVIGATION.factory}
      userEmail={session.email}
      signOutRedirectTo="/factory/login"
    >
      {children(ctx)}
    </PortalLayout>
  );
}

export function FactoryShell(props: FactoryShellProps) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-background text-sm text-muted-foreground">
          Verifying factory workspace...
        </main>
      }
    >
      <FactoryGate {...props} />
    </Suspense>
  );
}
