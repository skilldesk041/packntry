import { FactoryShell } from "@/components/factory/FactoryShell";
import { WarehouseStaffAssignForm } from "@/components/factory/WarehouseClients";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryEmployees, warehouses, warehouseStaffAssignments } from "@/server/db/schema";
import { asc, eq } from "drizzle-orm";

export default async function WarehouseStaffPage() {
  return (
    <FactoryShell
      pageTitle="Warehouse Staff & Access Assignments"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Warehouse", href: "/factory/warehouse" },
        { label: "Staff" },
      ]}
      requiredPermission={PERMISSION_CODES.WAREHOUSE_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [assignments, warehouseRows, empRows] = await Promise.all([
          db
            .select({
              id: warehouseStaffAssignments.id,
              warehouseName: warehouses.name,
              userId: warehouseStaffAssignments.userId,
              staffRole: warehouseStaffAssignments.staffRole,
              isActive: warehouseStaffAssignments.isActive,
            })
            .from(warehouseStaffAssignments)
            .innerJoin(warehouses, eq(warehouseStaffAssignments.warehouseId, warehouses.id))
            .where(eq(warehouseStaffAssignments.organizationId, ctx.organizationId)),
          db
            .select({ id: warehouses.id, code: warehouses.code, name: warehouses.name })
            .from(warehouses)
            .where(eq(warehouses.organizationId, ctx.organizationId))
            .orderBy(asc(warehouses.name)),
          db
            .select({
              userId: factoryEmployees.userId,
              employeeCode: factoryEmployees.employeeCode,
              fullName: factoryEmployees.fullName,
            })
            .from(factoryEmployees)
            .where(eq(factoryEmployees.organizationId, ctx.organizationId))
            .orderBy(asc(factoryEmployees.fullName)),
        ]);

        const canManage = ctx.permissions.has(PERMISSION_CODES.WAREHOUSE_MANAGE);

        return (
          <div className="space-y-6">
            {canManage && (
              <WarehouseStaffAssignForm
                warehouses={warehouseRows.map((w) => ({
                  id: w.id,
                  label: `${w.code} — ${w.name}`,
                }))}
                users={empRows.map((e) => ({
                  id: e.userId,
                  label: `${e.employeeCode} — ${e.fullName}`,
                }))}
              />
            )}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Warehouse Staff Assignments ({assignments.length})
              </h2>
              {assignments.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No warehouse-specific staff restrictions configured yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Warehouse</th>
                        <th className="py-2 pr-3">Staff Role</th>
                        <th className="py-2 pr-3">Active</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {assignments.map((a) => (
                        <tr key={a.id}>
                          <td className="py-2 pr-3">{a.warehouseName}</td>
                          <td className="py-2 pr-3 capitalize">{a.staffRole.replace(/_/g, " ")}</td>
                          <td className="py-2 pr-3">{a.isActive ? "Yes" : "No"}</td>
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
