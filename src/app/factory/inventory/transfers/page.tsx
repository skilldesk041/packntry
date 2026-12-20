import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { InventoryActionButton } from "@/components/factory/InventoryClients";
import { listTransfers } from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function InventoryTransfersPage() {
  return (
    <FactoryShell
      pageTitle="Stock Transfers"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Inventory", href: "/factory/inventory" },
        { label: "Transfers" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_INVENTORY_VIEW}
    >
      {(ctx) => <TransfersContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function TransfersContent({ organizationId }: { organizationId: string }) {
  const rows = await listTransfers(organizationId);

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-4 py-3">Transfer #</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Notes</th>
            <th className="px-4 py-3">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                No warehouse stock transfers created yet.
              </td>
            </tr>
          ) : (
            rows.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3 font-mono text-xs">{t.transferNumber}</td>
                <td className="px-4 py-3">
                  <CrmStatusPill status={t.status} />
                </td>
                <td className="px-4 py-3 text-xs">{t.notes || "—"}</td>
                <td className="px-4 py-3">
                  {t.status === "draft" || t.status === "submitted" ? (
                    <InventoryActionButton
                      endpoint="/api/factory/inventory/transfers"
                      payload={{ transferId: t.id, action: "approve" }}
                      label="Approve"
                    />
                  ) : t.status === "approved" ? (
                    <InventoryActionButton
                      endpoint="/api/factory/inventory/transfers"
                      payload={{ transferId: t.id, action: "dispatch" }}
                      label="Dispatch"
                    />
                  ) : t.status === "in_transit" ? (
                    <InventoryActionButton
                      endpoint="/api/factory/inventory/transfers"
                      payload={{ transferId: t.id, action: "receive" }}
                      label="Confirm Receipt"
                    />
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
