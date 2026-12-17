import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listPlatformUsers } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Users — Super Admin",
  robots: { index: false, follow: false },
};

async function UsersContent() {
  const result = await listPlatformUsers();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Platform Users</CardTitle>
      </CardHeader>
      <CardContent>
        {result.items.length === 0 ? (
          <EmptyState
            title="No Users Found"
            description="Registered platform users will appear here once created in PostgreSQL."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Verified</th>
                  <th className="py-2 pr-4">MFA</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.items.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-4 font-medium text-foreground">{u.email}</td>
                    <td className="py-2.5 pr-4 text-muted-foreground">{u.displayName ?? "—"}</td>
                    <td className="py-2.5 pr-4">{u.emailVerified ? "Yes" : "No"}</td>
                    <td className="py-2.5 pr-4">{u.twoFactorEnabled ? "Enabled" : "Off"}</td>
                    <td className="py-2.5">
                      <StatusBadge
                        status={
                          u.status === "active"
                            ? "active"
                            : u.status === "pending"
                              ? "pending"
                              : "inactive"
                        }
                        label={u.status}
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

export default function SuperAdminUsersPage() {
  return (
    <SuperAdminShell pageTitle="Users">
      <UsersContent />
    </SuperAdminShell>
  );
}
