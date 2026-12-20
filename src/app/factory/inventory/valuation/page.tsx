import { FactoryShell } from "@/components/factory/FactoryShell";
import {
  getInventoryDashboardSummary,
  listInventoryItems,
} from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function InventoryValuationPage() {
  return (
    <FactoryShell
      pageTitle="Inventory Valuation"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Inventory", href: "/factory/inventory" },
        { label: "Valuation" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_INVENTORY_COST_VIEW}
    >
      {(ctx) => <ValuationContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function ValuationContent({ organizationId }: { organizationId: string }) {
  const [summary, items] = await Promise.all([
    getInventoryDashboardSummary(organizationId),
    listInventoryItems(organizationId),
  ]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">
            Total Acquisition Cost Valuation (Moving Weighted Avg)
          </p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            INR {summary.totalPurchaseCostValuation}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">
            Estimated Finished-Goods Selling Valuation
          </p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            INR {summary.estimatedFinishedGoodsSellingValuation}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Physical On-Hand</th>
              <th className="px-4 py-3">Avg Unit Cost</th>
              <th className="px-4 py-3">Total Cost Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3 font-mono text-xs">{item.sku}</td>
                <td className="px-4 py-3 font-medium">{item.productName}</td>
                <td className="px-4 py-3">
                  {item.physicalOnHand} {item.baseUnitCode}
                </td>
                <td className="px-4 py-3">INR {item.averageUnitCost}</td>
                <td className="px-4 py-3 font-semibold">INR {item.totalCostValue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
