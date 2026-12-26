import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { RazorpayConfigCard } from "@/components/su/RazorpayConfigCard";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listIntegrationConfigs } from "@/modules/platform/admin-service";
import { getRazorpayPublicSummary } from "@/server/payments/razorpay-config";

export const metadata: Metadata = {
  title: "Integrations — Super Admin",
  robots: { index: false, follow: false },
};

async function IntegrationsContent() {
  const [configs, razorpaySummary] = await Promise.all([
    listIntegrationConfigs(),
    getRazorpayPublicSummary(),
  ]);
  return (
    <div className="space-y-6">
      <RazorpayConfigCard initial={razorpaySummary} />

      <Card>
        <CardHeader>
          <CardTitle>Platform Integrations</CardTitle>
        </CardHeader>
        <CardContent>
          {configs.length === 0 ? (
            <EmptyState
              title="No Integration Metadata Recorded"
              description="Integration statuses (email, payments, whatsapp, media_storage, monitoring) appear here once configured."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">Integration</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {configs.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 pr-4 font-medium">{c.displayName}</td>
                      <td className="py-2.5 pr-4">{c.category}</td>
                      <td className="py-2.5">
                        <StatusBadge
                          status={
                            c.status === "verified"
                              ? "active"
                              : c.status === "error"
                                ? "failed"
                                : "pending"
                          }
                          label={c.status}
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

export default function SuperAdminIntegrationsPage() {
  return (
    <SuperAdminShell pageTitle="Integrations">
      <IntegrationsContent />
    </SuperAdminShell>
  );
}
