import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { TotpSetupCard } from "@/components/su/TotpSetupCard";
import { Card, CardContent, CardHeader, CardTitle, StatCard } from "@/components/ui/Card";
import { getSecurityCenterSnapshot } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Security Center — Super Admin",
  robots: { index: false, follow: false },
};

async function SecurityContent() {
  const snap = await getSecurityCenterSnapshot();
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Suspended Users"
          value={snap.configured ? snap.suspendedUsers.length : null}
          unavailable={!snap.configured}
        />
        <StatCard
          label="Active Sessions (Sample)"
          value={snap.configured ? snap.activeSessions.length : null}
          unavailable={!snap.configured}
        />
        <StatCard
          label="Recent Failures"
          value={snap.configured ? snap.recentFailures.length : null}
          unavailable={!snap.configured}
        />
      </div>

      <TotpSetupCard />

      <Card>
        <CardHeader>
          <CardTitle>Recent Authentication &amp; Security Failures</CardTitle>
        </CardHeader>
        <CardContent>
          {snap.recentFailures.length === 0 ? (
            <EmptyState
              title="No Recent Security Failures"
              description="Failed authentication and denied authorization events appear here."
            />
          ) : (
            <ul className="divide-y divide-border text-sm">
              {snap.recentFailures.map((f) => (
                <li key={f.id} className="flex items-center justify-between py-2">
                  <span className="font-mono text-xs">{f.eventType}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {f.createdAt.toISOString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function SuperAdminSecurityPage() {
  return (
    <SuperAdminShell pageTitle="Security Center">
      <SecurityContent />
    </SuperAdminShell>
  );
}
