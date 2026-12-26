import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { DepartmentQuickForm } from "@/components/factory/FactoryMasterQuickForms";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listFactoryDepartments } from "@/modules/manufacturing/factory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Departments — Factory Portal",
  robots: { index: false, follow: false },
};

async function DepartmentsContent({ organizationId }: { organizationId: string }) {
  const depts = await listFactoryDepartments(organizationId);
  return (
    <div className="space-y-6">
      <DepartmentQuickForm />
      <Card>
        <CardHeader>
          <CardTitle>Factory Departments</CardTitle>
        </CardHeader>
        <CardContent>
          {depts.length === 0 ? (
            <EmptyState
              title="No Departments Created"
              description="Add departments such as Production, Quality Control, or Dispatch above."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">Code</th>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {depts.map((d) => (
                    <tr key={d.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs">{d.code}</td>
                      <td className="py-2.5 pr-4 font-medium">{d.name}</td>
                      <td className="py-2.5">
                        <StatusBadge
                          status={d.status === "active" ? "active" : "inactive"}
                          label={d.status}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function FactoryDepartmentsPage() {
  return (
    <FactoryShell
      pageTitle="Departments"
      requiredPermission={PERMISSION_CODES.FACTORY_DEPARTMENTS_READ}
    >
      {(ctx) => <DepartmentsContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}
