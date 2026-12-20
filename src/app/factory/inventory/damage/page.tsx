import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { DamageRecordForm, InventoryActionButton } from "@/components/factory/InventoryClients";
import {
  listDamageAndAlerts,
  listInventoryItems,
  listWarehouses,
} from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function InventoryDamagePage() {
  return (
    <FactoryShell
      pageTitle="Damage, Quarantine & Low-Stock Alerts"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Inventory", href: "/factory/inventory" },
        { label: "Damage & Alerts" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_INVENTORY_VIEW}
    >
      {(ctx) => (
        <DamageAndAlertsContent
          organizationId={ctx.organizationId}
          canWriteOff={ctx.permissions.has(PERMISSION_CODES.FACTORY_INVENTORY_WRITEOFF_APPROVE)}
        />
      )}
    </FactoryShell>
  );
}

async function DamageAndAlertsContent({
  organizationId,
  canWriteOff,
}: {
  organizationId: string;
  canWriteOff: boolean;
}) {
  const [{ damageRecords, alerts }, items, whData] = await Promise.all([
    listDamageAndAlerts(organizationId),
    listInventoryItems(organizationId),
    listWarehouses(organizationId),
  ]);

  return (
    <div className="space-y-6">
      <DamageRecordForm items={items} warehouses={whData.warehouses} />

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <div className="border-b border-border px-4 py-3 text-sm font-semibold">
          Damage, Wastage & Quarantine Records ({damageRecords.length})
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Record #</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Warehouse</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Qty</th>
              <th className="px-4 py-3">Status</th>
              {canWriteOff ? <th className="px-4 py-3">Write-Off</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {damageRecords.length === 0 ? (
              <tr>
                <td
                  colSpan={canWriteOff ? 7 : 6}
                  className="px-4 py-6 text-center text-muted-foreground"
                >
                  No damage or quarantine records.
                </td>
              </tr>
            ) : (
              damageRecords.map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-3 font-mono text-xs">{d.recordNumber}</td>
                  <td className="px-4 py-3 font-mono text-xs">{d.sku}</td>
                  <td className="px-4 py-3 text-xs">{d.warehouseName}</td>
                  <td className="px-4 py-3 text-xs capitalize">
                    {d.recordType.replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3">{d.quantity}</td>
                  <td className="px-4 py-3">
                    <CrmStatusPill status={d.status} />
                  </td>
                  {canWriteOff ? (
                    <td className="px-4 py-3">
                      {d.status !== "written_off" ? (
                        <InventoryActionButton
                          endpoint="/api/factory/inventory/damage"
                          payload={{ damageRecordId: d.id }}
                          label="Write Off"
                        />
                      ) : (
                        "—"
                      )}
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Inventory Alerts ({alerts.length})
        </h2>
        <div className="mt-3 space-y-2 text-xs">
          {alerts.length === 0 ? (
            <p className="text-muted-foreground">No inventory alerts.</p>
          ) : (
            alerts.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded border border-border p-2.5"
              >
                <div>
                  <span className="font-semibold uppercase">
                    {a.alertType.replace(/_/g, " ")}:{" "}
                  </span>
                  <span>{a.message}</span>
                </div>
                <CrmStatusPill status={a.status} />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
