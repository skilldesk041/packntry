import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { HrHubClient } from "@/components/factory/hr/HrHubClient";
import { getHrOverview, listHrEmployees } from "@/modules/manufacturing/hr-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryDepartments } from "@/server/db/schema";

export const metadata: Metadata = {
  title: "HR Hub — Factory Portal",
  robots: { index: false, follow: false },
};

async function HrHubContent({ organizationId }: { organizationId: string }) {
  const [overview, employeeResult, departments] = await Promise.all([
    getHrOverview(organizationId),
    listHrEmployees(organizationId, { page: 1, pageSize: 50 }),
    getDb()
      .select({ id: factoryDepartments.id, name: factoryDepartments.name })
      .from(factoryDepartments)
      .where(eq(factoryDepartments.organizationId, organizationId))
      .orderBy(asc(factoryDepartments.name))
      .catch(() => []),
  ]);

  return (
    <HrHubClient
      initialOverview={overview}
      initialEmployees={employeeResult.items}
      initialDepartments={departments}
    />
  );
}

export default function FactoryEmployeesPage() {
  return (
    <FactoryShell pageTitle="HR Hub" requiredPermission={PERMISSION_CODES.FACTORY_EMPLOYEES_READ}>
      {(ctx) => <HrHubContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}
