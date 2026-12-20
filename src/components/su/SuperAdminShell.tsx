import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { PortalLayout } from "@/components/layout/PortalLayout";
import type { BreadcrumbItem } from "@/components/navigation/Navigation";
import { PORTAL_NAVIGATION } from "@/config/navigation";
import { PORTALS } from "@/config/portals";
import { getSession, requireSuperAdminWithMfa } from "@/server/auth/guards";

interface SuperAdminShellProps {
  pageTitle: string;
  breadcrumbs?: BreadcrumbItem[];
  children: ReactNode;
}

async function SuperAdminGate({ pageTitle, breadcrumbs, children }: SuperAdminShellProps) {
  const session = await getSession();
  if (!session) {
    redirect("/su/login");
  }
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fsu");
  }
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

  return (
    <PortalLayout
      portalName={PORTALS.su.name}
      pageTitle={pageTitle}
      breadcrumbs={breadcrumbs ?? [{ label: "Super Admin", href: "/su" }, { label: pageTitle }]}
      navGroups={PORTAL_NAVIGATION.su}
      userEmail={session.email}
      signOutRedirectTo="/su/login"
    >
      {children}
    </PortalLayout>
  );
}

export function SuperAdminShell(props: SuperAdminShellProps) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-background text-sm text-muted-foreground">
          Verifying Super Admin session...
        </main>
      }
    >
      <SuperAdminGate {...props} />
    </Suspense>
  );
}
