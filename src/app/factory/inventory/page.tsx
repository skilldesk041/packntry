import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { PostGrnButton } from "@/components/factory/InventoryClients";
import {
  getInventoryDashboardSummary,
  listPendingGrnsForInventory,
} from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

const INVENTORY_MODULES = [
  {
    href: "/factory/inventory/items",
    label: "All Stock Items",
    desc: "Balances, thresholds & SKUs",
  },
  {
    href: "/factory/inventory/items?type=raw_material",
    label: "Raw Materials",
    desc: "Paper reels, adhesives & inputs",
  },
  {
    href: "/factory/inventory/items?type=finished_good",
    label: "Finished Goods",
    desc: "Cups, plates, bowls & cartons",
  },
  {
    href: "/factory/inventory/items?type=packaging_material",
    label: "Packaging Materials",
    desc: "Sleeves, boxes & wraps",
  },
  {
    href: "/factory/inventory/warehouses",
    label: "Warehouses & Bins",
    desc: "Storage locations & zones",
  },
  {
    href: "/factory/inventory/batches",
    label: "Batches & Lots",
    desc: "FEFO/FIFO expiry & supplier lots",
  },
  {
    href: "/factory/inventory/ledger",
    label: "Stock Ledger & Inward/Outward",
    desc: "Immutable movement history",
  },
  {
    href: "/factory/inventory/transfers",
    label: "Stock Transfers",
    desc: "Warehouse-to-warehouse transit",
  },
  {
    href: "/factory/inventory/adjustments",
    label: "Adjustments & Counts",
    desc: "Physical counts & approvals",
  },
  {
    href: "/factory/inventory/damage",
    label: "Damage, Quarantine & Alerts",
    desc: "Inspection, write-off & low stock",
  },
  {
    href: "/factory/inventory/valuation",
    label: "Inventory Valuation",
    desc: "Moving weighted-average cost",
  },
  {
    href: "/factory/inventory/reports",
    label: "Reports & CSV Export",
    desc: "Permission-checked exports",
  },
  {
    href: "/factory/inventory/settings",
    label: "Inventory Settings",
    desc: "Costing method & contracts",
  },
];

export default function InventoryDashboardPage() {
  return (
    <FactoryShell
      pageTitle="Inventory & Stock Management"
      breadcrumbs={[{ label: "Factory", href: "/factory" }, { label: "Inventory" }]}
      requiredPermission={PERMISSION_CODES.FACTORY_INVENTORY_VIEW}
    >
      {(ctx) => (
        <InventoryDashboardContent
          organizationId={ctx.organizationId}
          canViewCost={ctx.permissions.has(PERMISSION_CODES.FACTORY_INVENTORY_COST_VIEW)}
        />
      )}
    </FactoryShell>
  );
}

async function InventoryDashboardContent({
  organizationId,
  canViewCost,
}: {
  organizationId: string;
  canViewCost: boolean;
}) {
  const [summary, pendingGrns] = await Promise.all([
    getInventoryDashboardSummary(organizationId),
    listPendingGrnsForInventory(organizationId),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Inventory Overview</h1>
          <p className="text-sm text-muted-foreground">
            Authoritative stock buckets, moving weighted-average valuation, and immutable movement
            ledger.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/factory/inventory/ledger"
            className="inline-flex h-9 items-center rounded-md border border-border bg-surface px-4 text-sm font-medium hover:bg-muted"
          >
            Post Movement
          </Link>
          <Link
            href="/factory/inventory/items"
            className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-white hover:bg-primary/90"
          >
            Stock Items
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Tracked SKUs"
          value={String(summary.totalItems)}
          sub={`RM: ${summary.rawMaterialsCount} | FG: ${summary.finishedGoodsCount} | Pkg: ${summary.packagingMaterialsCount}`}
        />
        <MetricCard
          label="Available Stock"
          value={summary.totalAvailableStock}
          sub={`Reserved: ${summary.totalReservedStock} | Committed: ${summary.totalCommittedStock}`}
        />
        <MetricCard
          label="Low / Out of Stock"
          value={`${summary.lowStockItems} / ${summary.outOfStockItems}`}
          sub={`${summary.openAlertsCount} open alerts | ${summary.pendingTransfersCount} active transfers`}
        />
        <MetricCard
          label="Damaged & Quarantined"
          value={summary.totalDamagedQuarantinedStock}
          sub={`${summary.warehousesCount} active warehouses`}
        />
        {canViewCost ? (
          <>
            <MetricCard
              label="Purchase Cost Valuation"
              value={`INR ${summary.totalPurchaseCostValuation}`}
              sub="Moving weighted-average cost"
            />
            <MetricCard
              label="Est. Finished-Goods Selling Value"
              value={`INR ${summary.estimatedFinishedGoodsSellingValuation}`}
              sub="Distinct from acquisition cost"
            />
          </>
        ) : null}
      </div>

      {pendingGrns.length > 0 ? (
        <div className="rounded-xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold text-foreground">
            Phase 10 GRNs Pending Inventory Posting ({pendingGrns.length})
          </h2>
          <div className="mt-3 space-y-2 text-xs">
            {pendingGrns.map((g) => (
              <div
                key={g.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-border p-2.5"
              >
                <div>
                  <span className="font-mono font-semibold">{g.grnNumber}</span>
                  <span className="ml-2 text-muted-foreground">
                    PO: {g.poNumber} | Date: {g.receiptDate}
                  </span>
                </div>
                <PostGrnButton goodsReceiptId={g.id} warehouses={summary.warehouses} />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {INVENTORY_MODULES.map((mod) => (
          <Link
            key={mod.href}
            href={mod.href}
            className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/50"
          >
            <p className="text-sm font-semibold text-foreground">{mod.label}</p>
            <p className="mt-1 text-xs text-muted-foreground">{mod.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

function MetricCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-bold text-foreground">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}
