import { Suspense } from "react";
import { AttendanceManagerClient } from "@/components/factory/AttendanceManagerClient";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { getAttendanceManagerData } from "@/modules/manufacturing/attendance-manager-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

type AttendanceSearchParams = {
  date?: string;
  month?: string;
};

async function AttendanceManagerContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<AttendanceSearchParams>;
}) {
  const params = await searchParamsPromise;
  return (
    <FactoryShell
      pageTitle="Attendance Manager"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "HR & Attendance", href: "/factory/employees" },
        { label: "Attendance Manager" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_EMPLOYEES_READ}
    >
      {async (ctx) => {
        const data = await getAttendanceManagerData(ctx.organizationId, {
          date: params.date,
          month: params.month,
        });
        return <AttendanceManagerClient data={data} />;
      }}
    </FactoryShell>
  );
}

export default function FactoryAttendancePage({
  searchParams,
}: {
  searchParams: Promise<AttendanceSearchParams>;
}) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted-surface" />}>
      <AttendanceManagerContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
