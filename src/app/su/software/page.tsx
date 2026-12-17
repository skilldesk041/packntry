import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listSoftwareProducts } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Software Products — Super Admin",
  robots: { index: false, follow: false },
};

async function SoftwareContent() {
  const products = await listSoftwareProducts();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Software Product Catalogue</CardTitle>
      </CardHeader>
      <CardContent>
        {products.length === 0 ? (
          <EmptyState
            title="No Software Products Configured"
            description="Configure Mera Vyapar and future software products via POST /api/su/saas."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Slug</th>
                  <th className="py-2 pr-4">Availability</th>
                  <th className="py-2">Publication</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4 font-medium">{p.name}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs">{p.slug}</td>
                    <td className="py-2.5 pr-4">{p.availabilityStatus}</td>
                    <td className="py-2.5">
                      <StatusBadge
                        status={p.publicationStatus === "published" ? "active" : "pending"}
                        label={p.publicationStatus}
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

export default function SuperAdminSoftwarePage() {
  return (
    <SuperAdminShell pageTitle="Software Products">
      <SoftwareContent />
    </SuperAdminShell>
  );
}
