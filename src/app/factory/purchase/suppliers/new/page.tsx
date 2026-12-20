import { FactoryShell } from "@/components/factory/FactoryShell";
import { SupplierCreateClient } from "@/components/factory/SupplierCreateClient";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function NewSupplierPage() {
  return (
    <FactoryShell
      pageTitle="New Supplier"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Suppliers", href: "/factory/purchase/suppliers" },
        { label: "New" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_SUPPLIERS_CREATE}
    >
      {() => <SupplierCreateClient />}
    </FactoryShell>
  );
}
