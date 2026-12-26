import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { InlineAlert } from "@/components/feedback/Feedback";
import type { BreadcrumbItem } from "@/components/navigation/Navigation";
import { Button } from "@/components/ui/Button";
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

async function FactoryGate({ pageTitle, requiredPermission, children }: FactoryShellProps) {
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
    return (
      <div className="space-y-6">
        <InlineAlert variant="warning" title={`${pageTitle} — Restricted Module`}>
          Your factory role does not include the required permission to access{" "}
          <strong>{pageTitle}</strong>. You remain signed in as <strong>{session.email}</strong>.
        </InlineAlert>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span>Access Restricted</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>
              Required permission:{" "}
              <span className="rounded bg-background px-2 py-0.5 font-mono text-xs text-foreground">
                {requiredPermission}
              </span>
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link href="/factory">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
                >
                  Back to Overview
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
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
