import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import type { BreadcrumbItem } from "@/components/navigation/Navigation";
import { getFactoryContext, type FactoryContext } from "@/modules/manufacturing/factory-context";
import type { PermissionCode } from "@/server/auth/constants";
import { getSession } from "@/server/auth/guards";

interface FactoryShellProps {
  pageTitle: string;
  breadcrumbs?: BreadcrumbItem[];
  requiredPermission?: PermissionCode;
  children: (ctx: FactoryContext) => ReactNode;
}

async function FactoryGate({ requiredPermission, children }: FactoryShellProps) {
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

  return <>{children(ctx)}</>;
}

export function FactoryShell(props: FactoryShellProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse py-4">
          <div className="h-6 w-48 rounded bg-muted/60" />
          <div className="h-40 w-full rounded-xl bg-muted/40" />
        </div>
      }
    >
      <FactoryGate {...props} />
    </Suspense>
  );
}
