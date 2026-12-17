import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listAuditLogs } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Audit Logs — Super Admin",
  robots: { index: false, follow: false },
};

async function AuditLogsContent() {
  const result = await listAuditLogs();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Administrative &amp; Security Audit Logs</CardTitle>
      </CardHeader>
      <CardContent>
        {result.items.length === 0 ? (
          <EmptyState
            title="No Audit Events Recorded"
            description="Authentication and administrative mutations are recorded in audit.security_events."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Event</th>
                  <th className="py-2 pr-4">Outcome</th>
                  <th className="py-2">Timestamp (UTC)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.items.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{ev.eventType}</td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge
                        status={ev.outcome === "success" ? "active" : "failed"}
                        label={ev.outcome}
                      />
                    </td>
                    <td className="py-2.5 font-mono text-xs text-muted-foreground">
                      {ev.createdAt.toISOString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function SuperAdminAuditLogsPage() {
  return (
    <SuperAdminShell pageTitle="Audit Logs">
      <AuditLogsContent />
    </SuperAdminShell>
  );
}
