import { FactoryShell } from "@/components/factory/FactoryShell";
import { AttendanceClient } from "@/components/factory/OnboardingClients";
import { listAttendanceAndShifts } from "@/modules/manufacturing/onboarding-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function FactoryAttendancePage() {
  return (
    <FactoryShell
      pageTitle="Employee Attendance & Shift Management"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Setup & Readiness", href: "/factory/setup" },
        { label: "Attendance & Shifts" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_EMPLOYEES_READ}
    >
      {async (ctx) => {
        const data = await listAttendanceAndShifts(ctx);
        return (
          <AttendanceClient
            employees={data.employees}
            shifts={data.shifts}
            initialRecords={data.records}
          />
        );
      }}
    </FactoryShell>
  );
}
