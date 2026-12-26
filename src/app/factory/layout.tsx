import { Suspense, type ReactNode } from "react";
import { FactoryPortalFrame } from "@/components/factory/FactoryPortalFrame";
import { getFactoryContext } from "@/modules/manufacturing/factory-context";
import { getFactoryDashboardData } from "@/modules/manufacturing/factory-dashboard-service";
import { getSession } from "@/server/auth/guards";

async function FactoryLayoutShell({ children }: { children: ReactNode }) {
  const session = await getSession().catch(() => null);
  const factoryCtx =
    session?.status === "active" && session.emailVerified
      ? await getFactoryContext().catch(() => null)
      : null;

  const summary = factoryCtx
    ? await getFactoryDashboardData(
        factoryCtx.organizationId,
        factoryCtx.organizationName,
        "30"
      ).catch(() => null)
    : null;

  return (
    <FactoryPortalFrame
      loginPath="/factory/login"
      signOutRedirectTo="/factory/login"
      isAuthorized={Boolean(factoryCtx)}
      factoryName={summary?.factoryProfile.factoryName ?? factoryCtx?.organizationName}
      factoryCode={factoryCtx?.employeeCode}
      isVerified={summary?.factoryProfile.isVerified ?? false}
      userName={factoryCtx?.fullName ?? session?.displayName ?? undefined}
      userEmail={factoryCtx ? session?.email : undefined}
    >
      {children}
    </FactoryPortalFrame>
  );
}

export default function FactoryRootLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background">{children}</div>}>
      <FactoryLayoutShell>{children}</FactoryLayoutShell>
    </Suspense>
  );
}
