import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { getManufacturingDashboardSummary } from "@/modules/manufacturing/production-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

const MANUFACTURING_MODULES = [
  {
    href: "/factory/manufacturing/boms",
    label: "Bills of Materials",
    desc: "Versioned BOM recipes & costings",
  },
  {
    href: "/factory/manufacturing/plans",
    label: "Production Planning",
    desc: "Daily, weekly & monthly schedules",
  },
  {
    href: "/factory/manufacturing/orders",
    label: "Manufacturing Orders",
    desc: "Release, reserve stock & execute",
  },
  {
    href: "/factory/manufacturing/batches",
    label: "Production Batches",
    desc: "Lot traceability & output logs",
  },
  {
    href: "/factory/manufacturing/machines",
    label: "Machines & Maintenance",
    desc: "Equipment, downtime & service",
  },
  {
    href: "/factory/manufacturing/shifts",
    label: "Shifts & Operators",
    desc: "Shift roster & line supervision",
  },
  {
    href: "/factory/manufacturing/quality",
    label: "Quality Control & Rework",
    desc: "Inspections, defects & rework",
  },
  {
    href: "/factory/manufacturing/wastage",
    label: "Wastage & Scrap",
    desc: "Process loss & recoverable scrap",
  },
  {
    href: "/factory/manufacturing/costing",
    label: "Manufacturing Costing",
    desc: "Actual vs estimated unit cost",
  },
  {
    href: "/factory/manufacturing/settings",
    label: "Manufacturing Settings",
    desc: "Sequences & downstream contracts",
  },
];

export default async function ManufacturingDashboardPage() {
  return (
    <FactoryShell
      pageTitle="Manufacturing & Production"
      breadcrumbs={[{ label: "Factory Portal", href: "/factory" }, { label: "Manufacturing" }]}
      requiredPermission={PERMISSION_CODES.FACTORY_MANUFACTURING_VIEW}
    >
      {async (ctx) => {
        const summary = await getManufacturingDashboardSummary(ctx.organizationId);
        return (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Manufacturing Orders</p>
                <p className="mt-1 text-2xl font-bold text-foreground">{summary.totalOrders}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {summary.inProgressOrders} in progress · {summary.pendingOrders} pending
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Completed Production</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">
                  {summary.completedOrders}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Accepted: {summary.acceptedOutputQty} · Delayed: {summary.delayedOrders}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Machines Running</p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {summary.machinesRunning}/{summary.machinesTotal}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Active batches: {summary.activeBatches}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Quality &amp; Wastage</p>
                <p className="mt-1 text-2xl font-bold text-amber-700">{summary.qcPendingBatches}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  QC pending · Wastage {summary.totalWastageQty}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Manufacturing Cost</p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  ₹{Number(summary.totalManufacturingCost).toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Avg unit cost: ₹{summary.averageCostPerUnit}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {MANUFACTURING_MODULES.map((mod) => (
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
                <h2 className="text-sm font-semibold text-foreground">
                  Recent Manufacturing Orders
                </h2>
                <Link
                  href="/factory/manufacturing/orders"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  View all orders →
                </Link>
              </div>
              {summary.recentOrders.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No manufacturing orders recorded yet. Create a BOM and Manufacturing Order to
                  begin.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">MO Number</th>
                        <th className="py-2 pr-3">BOM Ver</th>
                        <th className="py-2 pr-3">Planned Qty</th>
                        <th className="py-2 pr-3">Accepted Qty</th>
                        <th className="py-2 pr-3">Priority</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {summary.recentOrders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">
                            <Link
                              href={`/factory/manufacturing/orders/${o.id}`}
                              className="text-primary hover:underline"
                            >
                              {o.moNumber}
                            </Link>
                          </td>
                          <td className="py-2 pr-3">v{o.bomVersion}</td>
                          <td className="py-2 pr-3">{o.plannedQuantity}</td>
                          <td className="py-2 pr-3">{o.acceptedQuantity}</td>
                          <td className="py-2 pr-3 uppercase">{o.priority}</td>
                          <td className="py-2 pr-3 capitalize">{o.status.replace(/_/g, " ")}</td>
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
