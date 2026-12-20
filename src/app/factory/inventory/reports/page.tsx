import { FactoryShell } from "@/components/factory/FactoryShell";
import { getInventoryDashboardSummary } from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function InventoryReportsPage() {
  return (
    <FactoryShell
      pageTitle="Inventory Reports & Export"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Inventory", href: "/factory/inventory" },
        { label: "Reports" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_INVENTORY_REPORTS_VIEW}
    >
      {(ctx) => (
        <ReportsContent
          organizationId={ctx.organizationId}
          canExport={ctx.permissions.has(PERMISSION_CODES.FACTORY_INVENTORY_REPORTS_EXPORT)}
        />
      )}
    </FactoryShell>
  );
}

async function ReportsContent({
  organizationId,
  canExport,
}: {
  organizationId: string;
  canExport: boolean;
}) {
  const summary = await getInventoryDashboardSummary(organizationId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">Stock Summary Export</h2>
          <p className="text-xs text-muted-foreground">
            CSV export respects organization isolation and strips cost columns unless{" "}
            <code>inventory.cost.view</code> is granted.
          </p>
        </div>
        {canExport ? (
          <a
            href="/api/factory/inventory/export"
            className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-white hover:bg-primary/90"
          >
            Download Stock CSV
          </a>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Total Tracked SKUs</p>
          <p className="mt-1 text-xl font-bold">{summary.totalItems}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Low / Out of Stock</p>
          <p className="mt-1 text-xl font-bold">
            {summary.lowStockItems} / {summary.outOfStockItems}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Open Alerts</p>
          <p className="mt-1 text-xl font-bold">{summary.openAlertsCount}</p>
        </div>
      </div>
    </div>
  );
}
