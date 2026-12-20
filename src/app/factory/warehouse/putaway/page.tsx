import { FactoryShell } from "@/components/factory/FactoryShell";
import { PutawayCompleteForm } from "@/components/factory/WarehouseClients";
import { listStorageLocations } from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { putawayTasks } from "@/server/db/schema";
import { desc, eq } from "drizzle-orm";

export default async function PutawayPage() {
  return (
    <FactoryShell
      pageTitle="Putaway Tasks"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Warehouse", href: "/factory/warehouse" },
        { label: "Putaway" },
      ]}
      requiredPermission={PERMISSION_CODES.WAREHOUSE_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [tasks, locations] = await Promise.all([
          db
            .select()
            .from(putawayTasks)
            .where(eq(putawayTasks.organizationId, ctx.organizationId))
            .orderBy(desc(putawayTasks.createdAt))
            .limit(50),
          listStorageLocations(ctx.organizationId),
        ]);

        const pendingTasks = tasks.filter(
          (t) => t.status !== "completed" && t.status !== "cancelled"
        );
        const canPutaway = ctx.permissions.has(PERMISSION_CODES.WAREHOUSE_PUTAWAY_EXECUTE);

        return (
          <div className="space-y-6">
            {canPutaway && pendingTasks.length > 0 && (
              <PutawayCompleteForm
                tasks={pendingTasks.map((t) => ({
                  id: t.id,
                  label: `${t.taskNumber} (Planned: ${t.plannedQuantity})`,
                }))}
                locations={locations.map((l) => ({
                  id: l.id,
                  label: `${l.code} — ${l.name}`,
                }))}
              />
            )}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Putaway Queue ({tasks.length})
              </h2>
              {tasks.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No putaway tasks yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Task #</th>
                        <th className="py-2 pr-3">Planned Qty</th>
                        <th className="py-2 pr-3">Putaway Qty</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {tasks.map((t) => (
                        <tr key={t.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">{t.taskNumber}</td>
                          <td className="py-2 pr-3">{t.plannedQuantity}</td>
                          <td className="py-2 pr-3">{t.putawayQuantity}</td>
                          <td className="py-2 pr-3 capitalize">{t.status.replace(/_/g, " ")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
