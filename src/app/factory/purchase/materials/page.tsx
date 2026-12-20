import { FactoryShell } from "@/components/factory/FactoryShell";
import { MaterialLinkForm } from "@/components/factory/PurchaseOperationsClients";
import { listProcurementMaterials, listSuppliers } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function PurchaseMaterialsPage() {
  return (
    <FactoryShell
      pageTitle="Procurement Materials & Supplier Links"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Materials" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_READ}
    >
      {(ctx) => <PurchaseMaterialsContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function PurchaseMaterialsContent({ organizationId }: { organizationId: string }) {
  const [{ purchasableProducts, links, units }, supplierList] = await Promise.all([
    listProcurementMaterials(organizationId),
    listSuppliers(organizationId),
  ]);

  return (
    <div className="space-y-6">
      <MaterialLinkForm suppliers={supplierList} materials={purchasableProducts} units={units} />

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3">Product ID</th>
              <th className="px-4 py-3">Purchase Unit</th>
              <th className="px-4 py-3">Conv to Base</th>
              <th className="px-4 py-3">MOQ</th>
              <th className="px-4 py-3">Last Quoted</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {links.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No supplier-material links configured yet.
                </td>
              </tr>
            ) : (
              links.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 font-medium">
                    {l.supplierCode} — {l.supplierName}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{l.productId.slice(0, 8)}</td>
                  <td className="px-4 py-3">{l.purchaseUnitCode}</td>
                  <td className="px-4 py-3">{l.conversionToBase}</td>
                  <td className="px-4 py-3">{l.minOrderQuantity}</td>
                  <td className="px-4 py-3">{l.lastQuotedPrice || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
