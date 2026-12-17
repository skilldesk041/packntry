import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listDistributorApplications } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Distributor Applications — Super Admin",
  robots: { index: false, follow: false },
};

async function DistributorsAdminContent() {
  const apps = await listDistributorApplications();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Distributor Applications</CardTitle>
      </CardHeader>
      <CardContent>
        {apps.length === 0 ? (
          <EmptyState
            title="No Distributor Applications"
            description="Applications submitted via /distributors will appear here for administrative review."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Reference</th>
                  <th className="py-2 pr-4">Business</th>
                  <th className="py-2 pr-4">Region</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {apps.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{a.referenceNumber}</td>
                    <td className="py-2.5 pr-4 font-medium">{a.businessName}</td>
                    <td className="py-2.5 pr-4">
                      {a.city}, {a.state}
                    </td>
                    <td className="py-2.5">
                      <StatusBadge
                        status={
                          a.status === "approved"
                            ? "approved"
                            : a.status === "rejected"
                              ? "rejected"
                              : "pending"
                        }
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

export default function SuperAdminDistributorsPage() {
  return (
    <SuperAdminShell pageTitle="Distributor Applications">
      <DistributorsAdminContent />
    </SuperAdminShell>
  );
}
