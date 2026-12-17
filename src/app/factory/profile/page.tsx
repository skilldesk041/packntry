import type { Metadata } from "next";
import { KeyValueList } from "@/components/data-display/DetailView";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getFactoryEmployeeDetail } from "@/modules/manufacturing/factory-service";

export const metadata: Metadata = {
  title: "My Profile — Factory Portal",
  robots: { index: false, follow: false },
};

async function MyProfileContent({
  organizationId,
  employeeId,
}: {
  organizationId: string;
  employeeId: string;
}) {
  const emp = await getFactoryEmployeeDetail(organizationId, employeeId);
  return (
    <Card>
      <CardHeader>
        <CardTitle>My Employee Profile</CardTitle>
      </CardHeader>
      <CardContent>
        <KeyValueList
          items={[
            { label: "Employee Code", value: emp?.employeeCode ?? "—" },
            { label: "Full Name", value: emp?.fullName ?? "—" },
            { label: "Work Email", value: emp?.workEmail ?? "—" },
            { label: "Designation", value: emp?.designation ?? "—" },
            { label: "Status", value: emp?.employmentStatus ?? "—" },
            { label: "Contact Number", value: emp?.contactNumber ?? "—" },
          ]}
        />
      </CardContent>
    </Card>
  );
}

export default function FactoryProfilePage() {
  return (
    <FactoryShell pageTitle="My Profile">
      {(ctx) => (
        <MyProfileContent organizationId={ctx.organizationId} employeeId={ctx.employeeId} />
      )}
    </FactoryShell>
  );
}
