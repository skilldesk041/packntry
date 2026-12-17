import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listAdminEnquiries } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Business Enquiries — Super Admin",
  robots: { index: false, follow: false },
};

async function EnquiriesContent() {
  const enquiries = await listAdminEnquiries();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Business &amp; Contact Enquiries</CardTitle>
      </CardHeader>
      <CardContent>
        {enquiries.length === 0 ? (
          <EmptyState
            title="No Enquiries Received"
            description="Public contact, business, and product enquiries will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Reference</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Contact</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {enquiries.map((e) => (
                  <tr key={e.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{e.referenceNumber}</td>
                    <td className="py-2.5 pr-4">{e.enquiryType}</td>
                    <td className="py-2.5 pr-4 font-medium">{e.contactName}</td>
                    <td className="py-2.5 pr-4">
                      <a href={`mailto:${e.email}`} className="text-brand-primary hover:underline">
                        {e.email}
                      </a>
                    </td>
                    <td className="py-2.5">
                      <StatusBadge
                        status={
                          e.status === "new"
                            ? "pending"
                            : e.status === "closed"
                              ? "completed"
                              : "processing"
                        }
                        label={e.status}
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

export default function SuperAdminEnquiriesPage() {
  return (
    <SuperAdminShell pageTitle="Business Enquiries">
      <EnquiriesContent />
    </SuperAdminShell>
  );
}
