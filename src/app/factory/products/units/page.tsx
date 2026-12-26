import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { MeasurementUnitQuickForm } from "@/components/factory/FactoryMasterQuickForms";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { listMeasurementUnits } from "@/modules/manufacturing/product-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Measurement Units — Factory Portal",
  robots: { index: false, follow: false },
};

async function UnitsContent({ organizationId }: { organizationId: string }) {
  const units = await listMeasurementUnits(organizationId);
  return (
    <div className="space-y-6">
      <MeasurementUnitQuickForm />
      <Card>
        <CardHeader>
          <CardTitle>Units of Measurement</CardTitle>
        </CardHeader>
        <CardContent>
          {units.length === 0 ? (
            <EmptyState
              title="No Units Configured"
              description="Click 'Create Default Units' above or add a custom unit."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">Code</th>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Dimension</th>
                    <th className="py-2 text-right">Factor to Base</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {units.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs">{u.code}</td>
                      <td className="py-2.5 pr-4 font-medium">{u.name}</td>
                      <td className="py-2.5 pr-4">{u.dimension}</td>
                      <td className="py-2.5 text-right tabular-nums">{u.conversionFactorToBase}</td>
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

export default function FactoryProductUnitsPage() {
  return (
    <FactoryShell
      pageTitle="Measurement Units"
      requiredPermission={PERMISSION_CODES.FACTORY_PRODUCTS_READ}
    >
      {(ctx) => <UnitsContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}
