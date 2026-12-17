import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatINR } from "@/lib/utils";
import { listSaasPlans } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "SaaS Plans — Super Admin",
  robots: { index: false, follow: false },
};

async function PlansContent() {
  const plans = await listSaasPlans();
  return (
    <Card>
      <CardHeader>
        <CardTitle>SaaS Subscription Plans</CardTitle>
      </CardHeader>
      <CardContent>
        {plans.length === 0 ? (
          <EmptyState
            title="No SaaS Plans Configured"
            description="Create draft or published SaaS plans with exact INR pricing via POST /api/su/saas."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Interval</th>
                  <th className="py-2 pr-4 text-right">Price</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {plans.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{p.code}</td>
                    <td className="py-2.5 pr-4 font-medium">{p.name}</td>
                    <td className="py-2.5 pr-4">{p.billingInterval}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{formatINR(p.priceInr)}</td>
                    <td className="py-2.5">
                      <StatusBadge
                        status={p.status === "published" ? "active" : "pending"}
                        label={p.status}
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

export default function SuperAdminPlansPage() {
  return (
    <SuperAdminShell pageTitle="SaaS Plans">
      <PlansContent />
    </SuperAdminShell>
  );
}
