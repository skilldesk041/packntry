import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { InventoryItemCreateForm } from "@/components/factory/InventoryClients";
import { listInventoryItems, listWarehouses } from "@/modules/manufacturing/inventory-service";
import { getDb } from "@/server/db/client";
import { products } from "@/server/db/schema";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function InventoryItemsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; type?: string }>;
}) {
  return (
    <FactoryShell
      pageTitle="Inventory Stock Items"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Inventory", href: "/factory/inventory" },
        { label: "Items" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_INVENTORY_VIEW}
    >
      {(ctx) => (
        <InventoryItemsContent
          organizationId={ctx.organizationId}
          canViewCost={ctx.permissions.has(PERMISSION_CODES.FACTORY_INVENTORY_COST_VIEW)}
          searchParams={searchParams}
        />
      )}
    </FactoryShell>
  );
}

async function InventoryItemsContent({
  organizationId,
  canViewCost,
  searchParams,
}: {
  organizationId: string;
  canViewCost: boolean;
  searchParams: Promise<{ search?: string; type?: string }>;
}) {
  const params = await searchParams;
  const db = getDb();

  const [items, whData, productList] = await Promise.all([
    listInventoryItems(organizationId, {
      search: params.search,
      productType: params.type,
    }),
    listWarehouses(organizationId),
    db
      .select({
        id: products.id,
        productCode: products.productCode,
        name: products.name,
        baseUnitId: products.baseUnitId,
      })
      .from(products)
      .where(eq(products.organizationId, organizationId))
      .orderBy(asc(products.name)),
  ]);

  return (
    <div className="space-y-6">
      <InventoryItemCreateForm products={productList} warehouses={whData.warehouses} />

      <form className="flex flex-wrap gap-2">
        <input
          name="search"
          defaultValue={params.search ?? ""}
          placeholder="Search SKU or product..."
          className="h-9 rounded-md border border-border bg-surface px-3 text-sm"
        />
        <select
          name="type"
          defaultValue={params.type ?? "all"}
          className="h-9 rounded-md border border-border bg-surface px-3 text-sm"
        >
          <option value="all">All Item Types</option>
          <option value="raw_material">Raw Materials</option>
          <option value="finished_good">Finished Goods</option>
          <option value="packaging_material">Packaging Materials</option>
          <option value="consumable">Consumables</option>
          <option value="semi_finished">Semi-Finished</option>
        </select>
        <button
          type="submit"
          className="h-9 rounded-md border border-border bg-surface px-3 text-sm font-medium hover:bg-muted"
        >
          Filter
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Item Name</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Available</th>
              <th className="px-4 py-3">Reserved</th>
              <th className="px-4 py-3">Damaged/Quar.</th>
              <th className="px-4 py-3">Physical On-Hand</th>
              {canViewCost ? <th className="px-4 py-3">Avg Cost / Value</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.length === 0 ? (
              <tr>
                <td
                  colSpan={canViewCost ? 8 : 7}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No inventory items enabled yet.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-mono text-xs">
                    <Link
                      href={`/factory/inventory/${item.id}`}
                      className="text-primary hover:underline"
                    >
                      {item.sku}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-medium">{item.productName}</td>
                  <td className="px-4 py-3 text-xs capitalize">
                    {item.productType.replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {item.availableQuantity} {item.baseUnitCode}
                  </td>
                  <td className="px-4 py-3 text-xs">{item.reservedQuantity}</td>
                  <td className="px-4 py-3 text-xs">
                    {item.damagedQuantity} / {item.quarantinedQuantity}
                  </td>
                  <td className="px-4 py-3 font-semibold">{item.physicalOnHand}</td>
                  {canViewCost ? (
                    <td className="px-4 py-3 text-xs">
                      INR {item.averageUnitCost} (Val: {item.totalCostValue})
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
