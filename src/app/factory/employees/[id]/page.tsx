import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KeyValueList } from "@/components/data-display/DetailView";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getFactoryEmployeeDetail } from "@/modules/manufacturing/factory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Employee Detail — Factory Portal",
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
  const emp = await getFactoryEmployeeDetail(organizationId, id);
  if (!emp) notFound();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{emp.fullName}</CardTitle>
      </CardHeader>
      <CardContent>
        <KeyValueList
          items={[
            { label: "Employee Code", value: emp.employeeCode },
            { label: "Work Email", value: emp.workEmail },
            { label: "Designation", value: emp.designation ?? "—" },
            { label: "Employment Status", value: emp.employmentStatus },
            { label: "Joining Date", value: emp.joiningDate ?? "—" },
            { label: "Contact Number", value: emp.contactNumber ?? "—" },
          ]}
        />
      </CardContent>
    </Card>
  );
}

export default function FactoryEmployeeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <FactoryShell
      pageTitle="Employee Detail"
      requiredPermission={PERMISSION_CODES.FACTORY_EMPLOYEES_READ}
    >
      {(ctx) => (
        <EmployeeDetailContent organizationId={ctx.organizationId} paramsPromise={params} />
      )}
    </FactoryShell>
  );
}
