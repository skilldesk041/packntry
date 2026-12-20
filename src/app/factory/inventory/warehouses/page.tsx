import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { WarehouseCreateForm } from "@/components/factory/InventoryClients";
import { listWarehouses } from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function InventoryWarehousesPage() {
  return (
    <FactoryShell
      pageTitle="Warehouses & Storage Locations"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Inventory", href: "/factory/inventory" },
        { label: "Warehouses" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_INVENTORY_VIEW}
    >
      {(ctx) => <WarehousesContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function WarehousesContent({ organizationId }: { organizationId: string }) {
  const { warehouses, locations } = await listWarehouses(organizationId);

  return (
    <div className="space-y-6">
      <WarehouseCreateForm />

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Default</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {warehouses.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No warehouses configured yet.
                </td>
              </tr>
            ) : (
              warehouses.map((w) => (
                <tr key={w.id}>
                  <td className="px-4 py-3 font-mono text-xs">{w.code}</td>
                  <td className="px-4 py-3 font-medium">{w.name}</td>
                  <td className="px-4 py-3 text-xs capitalize">
                    {w.warehouseType.replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3 text-xs">{w.isDefault ? "Yes" : "No"}</td>
                  <td className="px-4 py-3">
                    <CrmStatusPill status={w.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {locations.length > 0 ? (
        <div className="rounded-xl border border-border bg-surface p-4 text-xs">
          <h2 className="text-sm font-semibold text-foreground">
            Storage Locations ({locations.length})
          </h2>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {locations.map((l) => (
              <div key={l.id} className="rounded border border-border p-2.5">
                <p className="font-mono font-semibold">{l.code}</p>
                <p>{l.name}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
