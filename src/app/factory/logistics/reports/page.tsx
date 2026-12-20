import { FactoryShell } from "@/components/factory/FactoryShell";
import { getLogisticsDashboardSummary } from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function LogisticsReportsPage() {
  return (
    <FactoryShell
      pageTitle="Logistics Reports & Analytics"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Logistics", href: "/factory/logistics" },
        { label: "Reports" },
      ]}
      requiredPermission={PERMISSION_CODES.LOGISTICS_REPORTS_VIEW}
    >
      {async (ctx) => {
        const summary = await getLogisticsDashboardSummary(ctx.organizationId);
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-4">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Shipments CSV Export</h2>
                <p className="text-xs text-muted-foreground">
                  Export shipment tracking, COD, shipping charges, and delivery status records.
                </p>
              </div>
              <a
                href="/api/factory/logistics/export"
                className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
              >
                Export CSV
              </a>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-surface p-4 text-xs">
                <p className="text-muted-foreground">Delivery Success Rate</p>
                <p className="mt-1 text-2xl font-bold">{summary.deliverySuccessRatePercent}%</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4 text-xs">
                <p className="text-muted-foreground">Customer Shipping Charges</p>
                <p className="mt-1 text-2xl font-bold">₹{summary.totalShippingCharges}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4 text-xs">
                <p className="text-muted-foreground">COD Pending Settlement</p>
                <p className="mt-1 text-2xl font-bold">₹{summary.codPendingSettlement}</p>
              </div>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
