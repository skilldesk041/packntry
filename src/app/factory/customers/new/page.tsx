import Link from "next/link";
import { CustomerCreateClient } from "@/components/factory/CustomerCreateClient";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Button } from "@/components/ui/Button";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function NewFactoryCustomerPage() {
  return (
    <FactoryShell
      pageTitle="New Customer"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Customers", href: "/factory/customers" },
        { label: "New Customer" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_CUSTOMERS_CREATE}
    >
      {() => (
        <div className="max-w-4xl space-y-6">
          <div className="flex justify-end">
            <Link href="/factory/customers">
              <Button variant="outline" size="sm">
                Back to Customers
              </Button>
            </Link>
          </div>
          <CustomerCreateClient />
        </div>
      )}
    </FactoryShell>
  );
}
