import { FactoryShell } from "@/components/factory/FactoryShell";
import { ShippingRateRuleCreateForm } from "@/components/factory/LogisticsClients";
import { listShippingRateRules } from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function ShippingRatesPage() {
  return (
    <FactoryShell
      pageTitle="Shipping Rate Rules"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Logistics", href: "/factory/logistics" },
        { label: "Rates" },
      ]}
      requiredPermission={PERMISSION_CODES.LOGISTICS_VIEW}
    >
      {async (ctx) => {
        const rules = await listShippingRateRules(ctx.organizationId);
        const canManage = ctx.permissions.has(PERMISSION_CODES.LOGISTICS_RATES_MANAGE);

        return (
          <div className="space-y-6">
            {canManage && <ShippingRateRuleCreateForm />}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Configured Rate Rules ({rules.length})
              </h2>
              {rules.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No shipping rate rules configured yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Rule Name</th>
                        <th className="py-2 pr-3">Method</th>
                        <th className="py-2 pr-3">Base Charge</th>
                        <th className="py-2 pr-3">Per Kg</th>
                        <th className="py-2 pr-3">COD Fee</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {rules.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2 pr-3 font-medium">{r.name}</td>
                          <td className="py-2 pr-3 capitalize">
                            {r.pricingMethod.replace(/_/g, " ")}
                          </td>
                          <td className="py-2 pr-3">₹{r.baseCharge}</td>
                          <td className="py-2 pr-3">₹{r.perKgRate}</td>
                          <td className="py-2 pr-3">₹{r.codHandlingFee}</td>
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
