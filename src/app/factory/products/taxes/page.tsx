import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { TaxMasterQuickForm } from "@/components/factory/FactoryMasterQuickForms";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { listTaxMasters } from "@/modules/manufacturing/product-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "GST & Tax Master — Factory Portal",
  robots: { index: false, follow: false },
};

async function TaxesContent({ organizationId }: { organizationId: string }) {
  const taxes = await listTaxMasters(organizationId);
  return (
    <div className="space-y-6">
      <TaxMasterQuickForm />
      <Card>
        <CardHeader>
          <CardTitle>GST &amp; Tax Master</CardTitle>
        </CardHeader>
        <CardContent>
          {taxes.length === 0 ? (
            <EmptyState
              title="No Tax Masters Configured"
              description="Use the GST quick-preset buttons above to add tax rates and HSN/SAC codes."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">Code</th>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">HSN/SAC</th>
                    <th className="py-2 text-right">Rate (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {taxes.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs">{t.code}</td>
                      <td className="py-2.5 pr-4 font-medium">{t.name}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs">{t.hsnSacCode ?? "—"}</td>
                      <td className="py-2.5 text-right tabular-nums">{t.ratePercent}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function FactoryProductTaxesPage() {
  return (
    <FactoryShell
      pageTitle="Taxes & HSN"
      requiredPermission={PERMISSION_CODES.FACTORY_PRODUCTS_READ}
    >
      {(ctx) => <TaxesContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}
