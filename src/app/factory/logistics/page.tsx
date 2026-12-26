import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { getLogisticsDashboardSummary } from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

const LOGISTICS_MODULES = [
  {
    href: "/factory/logistics/shipments",
    label: "All Shipments",
    desc: "Create, track & manage shipments",
  },
  {
    href: "/factory/logistics/partners",
    label: "Delivery Partners",
    desc: "Staff, local & courier partners",
  },
  {
    href: "/factory/logistics/vehicles",
    label: "Vehicles & Fleet",
    desc: "Load capacity & driver mapping",
  },
  { href: "/factory/logistics/runs", label: "Delivery Runs", desc: "Daily runs & stop sequences" },
  {
    href: "/factory/logistics/service-areas",
    label: "Service Areas & PINs",
    desc: "PIN serviceability & COD rules",
  },
  {
    href: "/factory/logistics/rates",
    label: "Shipping Rate Rules",
    desc: "Weight, volumetric & free thresholds",
  },
  {
    href: "/factory/logistics/cod",
    label: "COD Collections & Recon",
    desc: "Collected vs pending settlement",
  },
  {
    href: "/factory/logistics/rto",
    label: "Return to Origin (RTO)",
    desc: "Undelivered returns & inspection",
  },
  {
    href: "/factory/logistics/reports",
    label: "Logistics Reports",
    desc: "Performance, costs & CSV export",
  },
  {
    href: "/factory/logistics/settings",
    label: "Shipping Settings",
    desc: "Courier adapters & freight accounting",
  },
];

export default async function LogisticsDashboardPage() {
  return (
    <FactoryShell
      pageTitle="Shipping, Logistics & Delivery"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Shipping & Logistics" },
      ]}
      requiredPermission={PERMISSION_CODES.LOGISTICS_VIEW}
    >
      {async (ctx) => {
        const s = await getLogisticsDashboardSummary(ctx.organizationId);
        return (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Total Shipments</p>
                <p className="mt-1 text-2xl font-bold text-foreground">{s.totalShipments}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Assign: {s.awaitingAssignment} · Pickup: {s.awaitingPickup}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">In Motion</p>
                <p className="mt-1 text-2xl font-bold text-amber-700">
                  {s.pickedUp + s.inTransit + s.outForDelivery}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  OFD: {s.outForDelivery} · RTO: {s.rtoCount}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Delivered &amp; Success</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">{s.delivered}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Success: {s.deliverySuccessRatePercent}% · Failed: {s.failedAttempts}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Partners &amp; Charges</p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  {s.availablePartners}/{s.activePartners}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Charges: ₹{s.totalShippingCharges} · Cost: ₹{s.totalActualDeliveryCost}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">COD Pending / Collected</p>
                <p className="mt-1 text-2xl font-bold text-foreground">₹{s.codCollected}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pending Coll: ₹{s.codPendingCollection} · Settle: ₹{s.codPendingSettlement}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {LOGISTICS_MODULES.map((mod) => (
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
                <h2 className="text-sm font-semibold text-foreground">Recent Shipments</h2>
                <Link
                  href="/factory/logistics/shipments"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  View all shipments →
                </Link>
              </div>
              {s.recentShipments.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No shipments created yet. Configure a Service Area PIN code and create a shipment
                  from a verified fulfillment.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Shipment #</th>
                        <th className="py-2 pr-3">Tracking #</th>
                        <th className="py-2 pr-3">Order Ref</th>
                        <th className="py-2 pr-3">PIN</th>
                        <th className="py-2 pr-3">Payment</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {s.recentShipments.map((sh) => (
                        <tr key={sh.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">
                            <Link
                              href={`/factory/logistics/shipments/${sh.id}`}
                              className="text-primary hover:underline"
                            >
                              {sh.shipmentNumber}
                            </Link>
                          </td>
                          <td className="py-2 pr-3 font-mono">{sh.trackingNumber}</td>
                          <td className="py-2 pr-3 font-mono">{sh.sourceOrderNumber}</td>
                          <td className="py-2 pr-3 font-mono">{sh.destinationPinCode}</td>
                          <td className="py-2 pr-3 capitalize">{sh.paymentMethod}</td>
                          <td className="py-2 pr-3 capitalize">{sh.status.replace(/_/g, " ")}</td>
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
