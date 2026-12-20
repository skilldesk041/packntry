import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { ShipmentWorkflowPanel } from "@/components/factory/LogisticsClients";
import {
  getShipmentDetail,
  listDeliveryPartners,
  listDeliveryVehicles,
} from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

async function ShipmentDetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <FactoryShell
      pageTitle="Shipment Execution & Tracking"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Logistics", href: "/factory/logistics" },
        { label: "Shipments", href: "/factory/logistics/shipments" },
        { label: "Detail" },
      ]}
      requiredPermission={PERMISSION_CODES.LOGISTICS_VIEW}
    >
      {async (ctx) => {
        const [detail, partners, vehicles] = await Promise.all([
          getShipmentDetail(ctx.organizationId, id),
          listDeliveryPartners(ctx.organizationId),
          listDeliveryVehicles(ctx.organizationId),
        ]);

        if (!detail) {
          notFound();
        }

        return (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="font-mono text-xs text-muted-foreground">
                {detail.shipment.shipmentNumber} · {detail.shipment.trackingNumber}
              </p>
              <h2 className="text-lg font-bold text-foreground">
                {detail.shipment.recipientName} — PIN {detail.shipment.destinationPinCode}
              </h2>
              <p className="text-xs text-muted-foreground">
                Status:{" "}
                <span className="font-semibold capitalize">
                  {detail.shipment.status.replace(/_/g, " ")}
                </span>{" "}
                · Payment: {detail.shipment.paymentMethod.toUpperCase()} · COD: ₹
                {detail.shipment.codAmount} · Public Token:{" "}
                <span className="font-mono">{detail.shipment.trackingToken}</span>
              </p>
            </div>

            <ShipmentWorkflowPanel
              shipmentId={detail.shipment.id}
              paymentMethod={detail.shipment.paymentMethod}
              expectedCod={detail.shipment.codAmount}
              partners={partners.map((p) => ({
                id: p.id,
                label: `${p.partnerCode} — ${p.name}`,
              }))}
              vehicles={vehicles.map((v) => ({
                id: v.id,
                label: `${v.registrationRef} (${v.maxLoadKg} kg)`,
              }))}
            />

            <div className="rounded-xl border border-border bg-surface p-4">
              <h3 className="mb-3 text-sm font-semibold text-foreground">
                Immutable Shipment Timeline ({detail.events.length})
              </h3>
              <div className="space-y-2 text-xs">
                {detail.events.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between border-b border-border pb-2"
                  >
                    <div>
                      <span className="font-semibold capitalize">
                        {ev.newStatus.replace(/_/g, " ")}
                      </span>
                      {ev.reason && (
                        <span className="ml-2 text-muted-foreground">— {ev.reason}</span>
                      )}
                    </div>
                    <span className="font-mono text-muted-foreground">
                      {ev.eventTimestamp.toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}

export default function ShipmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-muted-foreground">
          Loading shipment details...
        </div>
      }
    >
      <ShipmentDetailLoader params={params} />
    </Suspense>
  );
}
