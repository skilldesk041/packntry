import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import type { BreadcrumbItem } from "@/components/navigation/Navigation";
import { getSession, requireSuperAdminWithMfa } from "@/server/auth/guards";

interface SuperAdminShellProps {
  pageTitle: string;
  breadcrumbs?: BreadcrumbItem[];
  children: ReactNode;
}

async function SuperAdminGate({ children }: SuperAdminShellProps) {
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

  return <>{children}</>;
}

export function SuperAdminShell(props: SuperAdminShellProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse py-4">
          <div className="h-6 w-48 rounded bg-muted/60" />
          <div className="h-40 w-full rounded-xl bg-muted/40" />
        </div>
      }
    >
      <SuperAdminGate {...props} />
    </Suspense>
  );
}
