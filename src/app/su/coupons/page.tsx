import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listSaasCoupons } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "SaaS Coupons — Super Admin",
  robots: { index: false, follow: false },
};

async function CouponsContent() {
  const coupons = await listSaasCoupons();
  return (
    <Card>
      <CardHeader>
        <CardTitle>SaaS Coupons</CardTitle>
      </CardHeader>
      <CardContent>
        {coupons.length === 0 ? (
          <EmptyState
            title="No Coupons Configured"
            description="Coupon redemption activates in Phase 16 alongside subscription billing."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4 text-right">Value</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {coupons.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{c.codeNormalized}</td>
                    <td className="py-2.5 pr-4">{c.discountType}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{c.discountValue}</td>
                    <td className="py-2.5">
                      <StatusBadge
                        status={c.status === "active" ? "active" : "inactive"}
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
  );
}

export default function SuperAdminCouponsPage() {
  return (
    <SuperAdminShell pageTitle="SaaS Coupons">
      <CouponsContent />
    </SuperAdminShell>
  );
}
