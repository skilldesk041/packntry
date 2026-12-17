import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listOrganizations } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Organizations — Super Admin",
  robots: { index: false, follow: false },
};

async function OrganizationsContent() {
  const orgs = await listOrganizations();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Organizations</CardTitle>
      </CardHeader>
      <CardContent>
        {orgs.length === 0 ? (
          <EmptyState
            title="No Organizations Registered"
            description="Organizations will appear here once provisioned in PostgreSQL."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Slug</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orgs.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 pr-4 font-medium">{o.name}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs">{o.slug}</td>
                    <td className="py-2.5 pr-4">{o.organizationType}</td>
                    <td className="py-2.5">
                      <StatusBadge
                        status={o.status === "active" ? "active" : "inactive"}
                        label={o.status}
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

export default function SuperAdminOrganizationsPage() {
  return (
    <SuperAdminShell pageTitle="Organizations">
      <OrganizationsContent />
    </SuperAdminShell>
  );
}
