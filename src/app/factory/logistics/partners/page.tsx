import { FactoryShell } from "@/components/factory/FactoryShell";
import { DeliveryPartnerCreateForm } from "@/components/factory/LogisticsClients";
import { listDeliveryPartners } from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function DeliveryPartnersPage() {
  return (
    <FactoryShell
      pageTitle="Delivery Partners"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Logistics", href: "/factory/logistics" },
        { label: "Delivery Partners" },
      ]}
      requiredPermission={PERMISSION_CODES.LOGISTICS_VIEW}
    >
      {async (ctx) => {
        const partners = await listDeliveryPartners(ctx.organizationId);
        const canManage = ctx.permissions.has(PERMISSION_CODES.LOGISTICS_PARTNERS_MANAGE);

        return (
          <div className="space-y-6">
            {canManage && <DeliveryPartnerCreateForm />}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Registered Delivery Partners ({partners.length})
              </h2>
              {partners.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No delivery partners registered yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Code</th>
                        <th className="py-2 pr-3">Name</th>
                        <th className="py-2 pr-3">Type</th>
                        <th className="py-2 pr-3">Phone</th>
                        <th className="py-2 pr-3">COD</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {partners.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">{p.partnerCode}</td>
                          <td className="py-2 pr-3">{p.name}</td>
                          <td className="py-2 pr-3 capitalize">
                            {p.partnerType.replace(/_/g, " ")}
                          </td>
                          <td className="py-2 pr-3">{p.contactPhone}</td>
                          <td className="py-2 pr-3">{p.codEligible ? "Yes" : "No"}</td>
                          <td className="py-2 pr-3">
                            {p.isActive ? (p.isAvailable ? "Available" : "Busy") : "Inactive"}
                          </td>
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
