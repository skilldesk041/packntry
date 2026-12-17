import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listFactoryActivity } from "@/modules/manufacturing/factory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Activity History — Factory Portal",
  robots: { index: false, follow: false },
};

async function ActivityContent({ organizationId }: { organizationId: string }) {
  const events = await listFactoryActivity(organizationId);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Factory Activity History</CardTitle>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <EmptyState
            title="No Factory Activity Recorded"
            description="Organization-scoped employee, department, approval, and settings events appear here."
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
                {events.map((ev) => (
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

export default function FactoryActivityPage() {
  return (
    <FactoryShell
      pageTitle="Activity History"
      requiredPermission={PERMISSION_CODES.FACTORY_ACTIVITY_READ}
    >
      {(ctx) => <ActivityContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}
