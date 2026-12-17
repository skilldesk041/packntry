import type { Metadata } from "next";
import { KeyValueList } from "@/components/data-display/DetailView";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getSystemHealthSnapshot } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "System Health — Super Admin",
  robots: { index: false, follow: false },
};

async function SystemHealthContent() {
  const snap = await getSystemHealthSnapshot();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Live System Health</CardTitle>
      </CardHeader>
      <CardContent>
        <KeyValueList
          items={[
            { label: "Environment", value: snap.environment },
            { label: "Database Status", value: snap.database.status },
            {
              label: "Database Latency",
              value: snap.database.latencyMs !== undefined ? `${snap.database.latencyMs} ms` : "—",
            },
            { label: "Pool Queries", value: snap.poolMetrics.totalQueries },
            { label: "Pool Failed Queries", value: snap.poolMetrics.failedQueries },
            { label: "Email Provider", value: snap.emailProvider },
          ]}
        />
      </CardContent>
    </Card>
  );
}

export default function SuperAdminSystemHealthPage() {
  return (
    <SuperAdminShell pageTitle="System Health">
      <SystemHealthContent />
    </SuperAdminShell>
  );
}
