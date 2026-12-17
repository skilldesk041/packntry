import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/Feedback";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listFactoryEmployees } from "@/modules/manufacturing/factory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Employees — Factory Portal",
  robots: { index: false, follow: false },
};

async function EmployeesContent({ organizationId }: { organizationId: string }) {
  const result = await listFactoryEmployees(organizationId);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Factory Employees</CardTitle>
      </CardHeader>
      <CardContent>
        {result.items.length === 0 ? (
          <EmptyState
            title="No Employees Found"
            description="Invited and active factory employees will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Designation</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.items.map((e) => (
                  <tr key={e.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{e.employeeCode}</td>
                    <td className="py-2.5 pr-4 font-medium">{e.fullName}</td>
                    <td className="py-2.5 pr-4 text-muted-foreground">{e.designation ?? "—"}</td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge
                        status={e.employmentStatus === "active" ? "active" : "pending"}
                        label={e.employmentStatus}
                      />
                    </td>
                    <td className="py-2.5">
                      <Link
                        href={`/factory/employees/${e.id}`}
                        className="text-brand-primary hover:underline"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function FactoryEmployeesPage() {
  return (
    <FactoryShell
      pageTitle="Employees"
      requiredPermission={PERMISSION_CODES.FACTORY_EMPLOYEES_READ}
    >
      {(ctx) => <EmployeesContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}
