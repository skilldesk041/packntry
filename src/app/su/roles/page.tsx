import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { listRolesAndPermissions } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Roles & Permissions — Super Admin",
  robots: { index: false, follow: false },
};

async function RolesContent() {
  const { roles } = await listRolesAndPermissions();
  return (
    <Card>
      <CardHeader>
        <CardTitle>RBAC Roles &amp; Permissions</CardTitle>
      </CardHeader>
      <CardContent>
        {roles.length === 0 ? (
          <EmptyState
            title="No Roles Synchronized"
            description="Run scripts/auth/sync-rbac.ts after applying migrations."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Scope</th>
                  <th className="py-2 pr-4">Domain</th>
                  <th className="py-2 text-right">Permissions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {roles.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{r.code}</td>
                    <td className="py-2.5 pr-4 font-medium">{r.name}</td>
                    <td className="py-2.5 pr-4">{r.scope}</td>
                    <td className="py-2.5 pr-4">{r.domain}</td>
                    <td className="py-2.5 text-right tabular-nums">{r.permissionCount}</td>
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

export default function SuperAdminRolesPage() {
  return (
    <SuperAdminShell pageTitle="Roles & Permissions">
      <RolesContent />
    </SuperAdminShell>
  );
}
