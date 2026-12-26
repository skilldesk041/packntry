import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { getWarehouseDashboardSummary } from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

const WAREHOUSE_MODULES = [
  {
    href: "/factory/warehouse/locations",
    label: "Storage Locations",
    desc: "Zone → Aisle → Rack → Shelf → Bin",
  },
  {
    href: "/factory/warehouse/receiving",
    label: "Goods Receiving",
    desc: "Inbound PO, FG & transfer receipts",
  },
  {
    href: "/factory/warehouse/putaway",
    label: "Putaway Tasks",
    desc: "Capacity & bin placement queue",
  },
  {
    href: "/factory/warehouse/fulfillments",
    label: "Order Fulfillment",
    desc: "Allocation, partial & child orders",
  },
  {
    href: "/factory/warehouse/picking",
    label: "Picking Workstation",
    desc: "Barcode-verified FIFO/FEFO picking",
  },
  {
    href: "/factory/warehouse/packing",
    label: "Packing Workstation",
    desc: "Packages, weights & materials",
  },
  {
    href: "/factory/warehouse/verification",
    label: "Final Verification",
    desc: "Pre-dispatch quality & count gate",
  },
  {
    href: "/factory/warehouse/dispatch",
    label: "Dispatch & Handover",
    desc: "Dispatch manifests & logistics handoff",
  },
  {
    href: "/factory/warehouse/returns",
    label: "Returns & Inspection",
    desc: "Quarantine & restock inspection",
  },
  {
    href: "/factory/warehouse/staff",
    label: "Warehouse Staff",
    desc: "Warehouse-scoped role assignments",
  },
  {
    href: "/factory/warehouse/reports",
    label: "Reports & Analytics",
    desc: "KPIs, aging & CSV export",
  },
  {
    href: "/factory/warehouse/settings",
    label: "Warehouse Settings",
    desc: "Sequences & integration contracts",
  },
];

export default async function WarehouseDashboardPage() {
  return (
    <FactoryShell
      pageTitle="Warehouse & Order Fulfillment"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Warehouse & Fulfillment" },
      ]}
      requiredPermission={PERMISSION_CODES.WAREHOUSE_VIEW}
    >
      {async (ctx) => {
        const s = await getWarehouseDashboardSummary(ctx.organizationId);
        return (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Warehouses &amp; Locations
                </p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {s.activeWarehouses}/{s.totalWarehouses}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {s.occupiedLocations}/{s.totalLocations} locations occupied
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Inbound &amp; Putaway</p>
                <p className="mt-1 text-2xl font-bold text-foreground">{s.pendingReceipts}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Today: {s.todaysIncoming} · Putaway: {s.pendingPutaway}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Inventory Pool</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">{s.availableInventory}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Reserved: {s.reservedInventory} · Damaged: {s.damagedInventory}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Fulfillment Pipeline</p>
                <p className="mt-1 text-2xl font-bold text-amber-700">{s.dispatchReady}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Alloc: {s.awaitingAllocation} · Pick: {s.awaitingPicking} · Pack:{" "}
                  {s.awaitingPacking}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Accuracy &amp; Returns</p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {s.fulfillmentAccuracyPercent}%
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Transfers: {s.pendingTransfers} · Returns: {s.returnsAwaitingInspection}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {WAREHOUSE_MODULES.map((mod) => (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/40 hover:bg-primary/5"
                >
                  <p className="text-sm font-semibold text-foreground">{mod.label}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{mod.desc}</p>
                </Link>
              ))}
            </div>

            <div className="rounded-xl border border-border bg-surface p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">Recent Fulfillments</h2>
                <Link
                  href="/factory/warehouse/fulfillments"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  View all fulfillments →
                </Link>
              </div>
              {s.recentFulfillments.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No fulfillment orders created yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Fulfillment #</th>
                        <th className="py-2 pr-3">Source Order</th>
                        <th className="py-2 pr-3">Type</th>
                        <th className="py-2 pr-3">Priority</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {s.recentFulfillments.map((f) => (
                        <tr key={f.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">
                            <Link
                              href={`/factory/warehouse/fulfillments/${f.id}`}
                              className="text-primary hover:underline"
                            >
                              {f.fulfillmentNumber}
                            </Link>
                          </td>
                          <td className="py-2 pr-3 font-mono">{f.sourceOrderNumber}</td>
                          <td className="py-2 pr-3 capitalize">{f.orderType}</td>
                          <td className="py-2 pr-3 uppercase">{f.priority}</td>
                          <td className="py-2 pr-3 capitalize">{f.status.replace(/_/g, " ")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
