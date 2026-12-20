import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { listShipments } from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function DeliveryPartnerPortalPage() {
  return (
    <FactoryShell
      pageTitle="Delivery Partner Field Portal"
      breadcrumbs={[{ label: "Delivery Portal" }]}
      requiredPermission={PERMISSION_CODES.LOGISTICS_VIEW}
    >
      {async (ctx) => {
        const allShipments = await listShipments(ctx.organizationId);
        const active = allShipments.filter((s) =>
          [
            "assigned",
            "picked_up",
            "in_transit",
            "out_for_delivery",
            "delivery_rescheduled",
          ].includes(s.status)
        );

        return (
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="text-sm font-semibold text-foreground">
                Active Assigned Deliveries ({active.length})
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Tap any shipment to confirm pickup, collect COD, verify OTP, or record delivery
                proof.
              </p>
            </div>

            {active.length === 0 ? (
              <div className="rounded-xl border border-border bg-surface p-6 text-center text-xs text-muted-foreground">
                No active deliveries assigned right now.
              </div>
            ) : (
              <div className="grid gap-3">
                {active.map((sh) => (
                  <Link
                    key={sh.id}
                    href={`/factory/logistics/shipments/${sh.id}`}
                    className="block rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold text-primary">
                        {sh.shipmentNumber}
                      </span>
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium capitalize">
                        {sh.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-foreground">
                      {sh.recipientName} · PIN {sh.destinationPinCode}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {sh.destinationAddress} · {sh.paymentMethod.toUpperCase()}
                      {sh.paymentMethod === "cod" ? ` (₹${sh.codAmount})` : ""}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        );
      }}
    </FactoryShell>
  );
}
