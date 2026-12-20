import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { InlineAlert } from "@/components/feedback/Feedback";
import type { BreadcrumbItem } from "@/components/navigation/Navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getFactoryContext, type FactoryContext } from "@/modules/manufacturing/factory-context";
import type { PermissionCode } from "@/server/auth/constants";
import { getSession } from "@/server/auth/guards";

interface FactoryShellProps {
  pageTitle: string;
  breadcrumbs?: BreadcrumbItem[];
  requiredPermission?: PermissionCode;
  allowPendingApproval?: boolean;
  children: (ctx: FactoryContext) => ReactNode;
}

async function FactoryGate({
  requiredPermission,
  allowPendingApproval,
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
    if (allowPendingApproval) {
      return (
        <div className="space-y-6">
          <InlineAlert variant="warning" title="Account Pending Super Admin Approval">
            You are signed in as <strong>{session.email}</strong>. Operational factory modules
            (Employees, Products, Inventory, Manufacturing, Warehouse, Logistics, and Accounts) are
            locked until a Super Admin approves your account as a Factory Owner on{" "}
            <span className="font-mono">/su/users</span>.
          </InlineAlert>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Account Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                <p>
                  Signed-in Email: <strong className="text-foreground">{session.email}</strong>
                </p>
                <p>
                  Factory Access: <strong className="text-amber-700">Pending Approval</strong>
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Locked Operations</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Product Master, Inventory, Production, Warehouse, Logistics, and GST Accounting
                unlock automatically once approved.
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Customer Portal &amp; Store</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                <p>You can still browse the public catalogue or customer portal.</p>
                <div className="flex gap-3 pt-1">
                  <Link href="/products" className="text-xs font-semibold text-primary underline">
                    Browse Products
                  </Link>
                  <Link href="/customer" className="text-xs font-semibold text-primary underline">
                    Customer Portal
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      );
    }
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
