import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { HrEmployeeProfileClient } from "@/components/factory/hr/HrEmployeeProfileClient";
import { getHrEmployeeProfile } from "@/modules/manufacturing/hr-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Employee Profile — HR Hub",
  robots: { index: false, follow: false },
};

async function EmployeeDetailContent({
  organizationId,
  paramsPromise,
}: {
  organizationId: string;
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  const profile = await getHrEmployeeProfile(organizationId, id);
  if (!profile) notFound();

  return <HrEmployeeProfileClient data={profile} />;
}

export default function FactoryEmployeeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <FactoryShell
      pageTitle="Employee Profile"
      requiredPermission={PERMISSION_CODES.FACTORY_EMPLOYEES_READ}
    >
      {(ctx) => (
        <EmployeeDetailContent organizationId={ctx.organizationId} paramsPromise={params} />
      )}
    </FactoryShell>
  );
}
