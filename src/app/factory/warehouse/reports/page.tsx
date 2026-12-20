import { FactoryShell } from "@/components/factory/FactoryShell";
import { getWarehouseDashboardSummary } from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function WarehouseReportsPage() {
  return (
    <FactoryShell
      pageTitle="Warehouse Analytics & Reports"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Warehouse", href: "/factory/warehouse" },
        { label: "Reports" },
      ]}
      requiredPermission={PERMISSION_CODES.WAREHOUSE_REPORTS_VIEW}
    >
      {async (ctx) => {
        const summary = await getWarehouseDashboardSummary(ctx.organizationId);
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-4">
              <div>
                <h2 className="text-sm font-semibold text-foreground">Fulfillment CSV Export</h2>
                <p className="text-xs text-muted-foreground">
                  Download sanitized fulfillment, priority, payment, and handover status records.
                </p>
              </div>
              <a
                href="/api/factory/warehouse/export"
                className="rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
              >
                Export CSV
              </a>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-surface p-4 text-xs">
                <p className="text-muted-foreground">Fulfillment Accuracy</p>
                <p className="mt-1 text-2xl font-bold">{summary.fulfillmentAccuracyPercent}%</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4 text-xs">
                <p className="text-muted-foreground">Completed Handovers</p>
                <p className="mt-1 text-2xl font-bold">{summary.completedFulfillments}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4 text-xs">
                <p className="text-muted-foreground">Pending Transfers</p>
                <p className="mt-1 text-2xl font-bold">{summary.pendingTransfers}</p>
              </div>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
