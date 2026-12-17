import { desc } from "drizzle-orm";
import Link from "next/link";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { distributorApplications } from "@/server/db/schema";

async function DistributorsContent() {
  const db = getDb();
  const items = await db
    .select({
      id: distributorApplications.id,
      referenceNumber: distributorApplications.referenceNumber,
      applicantName: distributorApplications.applicantName,
      businessName: distributorApplications.businessName,
      city: distributorApplications.city,
      state: distributorApplications.state,
      status: distributorApplications.status,
    })
    .from(distributorApplications)
    .orderBy(desc(distributorApplications.createdAt))
    .limit(50);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Review public distributor applications and partner profiles.
        </p>
        <Link href="/factory/crm">
          <Button variant="outline" size="sm">
            Back to CRM
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          {items.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="No Distributor Applications"
                description="Submitted distributor applications will appear here for review."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted-surface/60 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Business</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((d) => (
                    <tr key={d.id}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        {d.referenceNumber}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium">{d.businessName}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {d.city}, {d.state}
                      </td>
                      <td className="px-4 py-3">
                        <CrmStatusPill status={d.status} />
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

export default function FactoryCrmDistributorsPage() {
  return (
    <FactoryShell
      pageTitle="Distributor Applications"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "CRM", href: "/factory/crm" },
        { label: "Distributors" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_CRM_DISTRIBUTORS_MANAGE}
    >
      {() => <DistributorsContent />}
    </FactoryShell>
  );
}
