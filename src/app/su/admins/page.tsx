import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listAdministrators } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Administrators — Super Admin",
  robots: { index: false, follow: false },
};

async function AdminsContent() {
  const admins = await listAdministrators();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Platform Administrators</CardTitle>
      </CardHeader>
      <CardContent>
        {admins.length === 0 ? (
          <EmptyState
            title="No Administrators Listed"
            description="Provision a Super Admin via scripts/auth/provision-super-admin.ts."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">MFA</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {admins.map((a) => (
                  <tr key={`${a.userId}-${a.roleCode}`}>
                    <td className="py-2.5 pr-4 font-medium">{a.email}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs">{a.roleCode}</td>
                    <td className="py-2.5 pr-4">{a.twoFactorEnabled ? "Enrolled" : "Pending"}</td>
                    <td className="py-2.5">
                      <StatusBadge
                        status={a.status === "active" ? "active" : "inactive"}
                        label={a.status}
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
  );
}

export default function SuperAdminAdminsPage() {
  return (
    <SuperAdminShell pageTitle="Administrators">
      <AdminsContent />
    </SuperAdminShell>
  );
}
