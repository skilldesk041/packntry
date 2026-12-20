import { FactoryShell } from "@/components/factory/FactoryShell";
import { PurchaseOrderCreateClient } from "@/components/factory/PurchaseOrderCreateClient";
import { listProcurementMaterials, listSuppliers } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function NewPurchaseOrderPage() {
  return (
    <FactoryShell
      pageTitle="New Purchase Order"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Orders", href: "/factory/purchase/orders" },
        { label: "New" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_ORDERS_CREATE}
    >
      {(ctx) => <NewPurchaseOrderContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function NewPurchaseOrderContent({ organizationId }: { organizationId: string }) {
  const [supplierList, { purchasableProducts, units }] = await Promise.all([
    listSuppliers(organizationId),
    listProcurementMaterials(organizationId),
  ]);

  return (
    <PurchaseOrderCreateClient
      suppliers={supplierList}
      materials={purchasableProducts}
      units={units}
    />
  );
}
