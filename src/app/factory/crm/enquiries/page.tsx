import { desc } from "drizzle-orm";
import Link from "next/link";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { publicEnquiries } from "@/server/db/schema";

async function EnquiriesContent() {
  const db = getDb();
  const items = await db
    .select({
      id: publicEnquiries.id,
      referenceNumber: publicEnquiries.referenceNumber,
      enquiryType: publicEnquiries.enquiryType,
      contactName: publicEnquiries.contactName,
      businessName: publicEnquiries.businessName,
      email: publicEnquiries.email,
      status: publicEnquiries.status,
      createdAt: publicEnquiries.createdAt,
    })
    .from(publicEnquiries)
    .orderBy(desc(publicEnquiries.createdAt))
    .limit(50);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Shared public enquiries available for CRM lead conversion.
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
                title="No Website Enquiries"
                description="Submitted public contact, product, and wholesale enquiries will appear here."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted-surface/60 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((e) => (
                    <tr key={e.id}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        {e.referenceNumber}
                      </td>
                      <td className="px-4 py-3 text-xs">{e.enquiryType}</td>
                      <td className="px-4 py-3 text-xs">
                        {e.contactName} ({e.businessName || e.email})
                      </td>
                      <td className="px-4 py-3">
                        <CrmStatusPill status={e.status} />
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

export default function FactoryCrmEnquiriesPage() {
  return (
    <FactoryShell
      pageTitle="Website Enquiries"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "CRM", href: "/factory/crm" },
        { label: "Enquiries" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_CRM_ENQUIRIES_READ}
    >
      {() => <EnquiriesContent />}
    </FactoryShell>
  );
}
