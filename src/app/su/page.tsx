import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, InlineAlert } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, StatCard } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getSuperAdminOverview } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Super Admin Overview",
  robots: { index: false, follow: false },
};

async function OverviewContent() {
  const data = await getSuperAdminOverview();

  if (!data.configured || !data.metrics) {
    return (
      <InlineAlert variant="warning" title="Database Not Configured">
        Connect PostgreSQL (`DATABASE_URL`) and apply migrations to view live platform metrics.
      </InlineAlert>
    );
  }

  const m = data.metrics;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Users" value={m.totalUsers} />
        <StatCard label="Active Users" value={m.activeUsers} />
        <StatCard label="Suspended Users" value={m.suspendedUsers} />
        <StatCard label="Organizations" value={m.totalOrganizations} />
        <StatCard label="Published Products" value={m.publishedProducts} />
        <StatCard label="Pending Enquiries" value={m.pendingEnquiries} />
        <StatCard label="Pending Distributors" value={m.pendingDistributors} />
        <StatCard label="Active Subscriptions" unavailable supportingText="Phase 16" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Security Events</CardTitle>
          </CardHeader>
          <CardContent>
            {data.recentEvents.length === 0 ? (
              <EmptyState
                title="No Security Events Recorded"
                description="Audit events will appear here as authentication and administrative actions occur."
              />
            ) : (
              <ul className="divide-y divide-border text-sm">
                {data.recentEvents.map((ev) => (
                  <li key={ev.id} className="flex items-center justify-between py-2.5">
                    <span className="font-mono text-xs text-foreground">{ev.eventType}</span>
                    <StatusBadge
                      status={ev.outcome === "success" ? "active" : "failed"}
                      label={ev.outcome}
                    />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Link href="/su/website">
              <Button variant="outline" fullWidth>
                Manage Website CMS
              </Button>
            </Link>
            <Link href="/su/products">
              <Button variant="outline" fullWidth>
                Product Publications
              </Button>
            </Link>
            <Link href="/su/enquiries">
              <Button variant="outline" fullWidth>
                Review Enquiries
              </Button>
            </Link>
            <Link href="/su/distributors">
              <Button variant="outline" fullWidth>
                Distributor Applications
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function SuperAdminOverviewPage() {
  return (
    <SuperAdminShell
      pageTitle="Platform Overview"
      breadcrumbs={[{ label: "Super Admin" }, { label: "Overview" }]}
    >
      <OverviewContent />
    </SuperAdminShell>
  );
}
