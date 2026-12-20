import { FactoryShell } from "@/components/factory/FactoryShell";
import { ShiftCreateForm } from "@/components/factory/ProductionClients";
import { listShifts } from "@/modules/manufacturing/production-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryEmployees } from "@/server/db/schema";
import { asc, eq } from "drizzle-orm";

export default async function ShiftsPage() {
  return (
    <FactoryShell
      pageTitle="Production Shifts & Operators"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Manufacturing", href: "/factory/manufacturing" },
        { label: "Shifts" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_MANUFACTURING_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [shifts, empRows] = await Promise.all([
          listShifts(ctx.organizationId),
          db
            .select({
              id: factoryEmployees.id,
              employeeCode: factoryEmployees.employeeCode,
              fullName: factoryEmployees.fullName,
            })
            .from(factoryEmployees)
            .where(eq(factoryEmployees.organizationId, ctx.organizationId))
            .orderBy(asc(factoryEmployees.fullName)),
        ]);

        const canManage = ctx.permissions.has(PERMISSION_CODES.FACTORY_MANUFACTURING_SHIFTS_MANAGE);

        return (
          <div className="space-y-6">
            {canManage && (
              <ShiftCreateForm
                employees={empRows.map((e) => ({
                  id: e.id,
                  label: `${e.employeeCode} — ${e.fullName}`,
                }))}
              />
            )}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Configured Shifts ({shifts.length})
              </h2>
              {shifts.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No shifts configured yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Code</th>
                        <th className="py-2 pr-3">Shift Name</th>
                        <th className="py-2 pr-3">Timing</th>
                        <th className="py-2 pr-3">Active</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {shifts.map((s) => (
                        <tr key={s.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">{s.code}</td>
                          <td className="py-2 pr-3">{s.name}</td>
                          <td className="py-2 pr-3">
                            {s.startTime} — {s.endTime}
                          </td>
                          <td className="py-2 pr-3">{s.isActive ? "Active" : "Inactive"}</td>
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
