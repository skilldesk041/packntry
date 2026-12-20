import { FactoryShell } from "@/components/factory/FactoryShell";
import { listFinancialAuditLogs } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function FinancialAuditLogsPage() {
  return (
    <FactoryShell
      pageTitle="Financial Audit Logs"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Audit Logs" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_VIEW}
    >
      {async (ctx) => {
        const events = await listFinancialAuditLogs(ctx);
        return (
          <div className="overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Event Type</th>
                  <th className="px-4 py-3">Entity ID</th>
                  <th className="px-4 py-3">Actor User ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="px-4 py-2.5 text-xs">{ev.createdAt.toISOString()}</td>
                    <td className="px-4 py-2.5 font-medium">{ev.eventType}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">{ev.entityId}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">{ev.actorUserId ?? "system"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }}
    </FactoryShell>
  );
}
