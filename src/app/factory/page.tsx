import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, InlineAlert } from "@/components/feedback/Feedback";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, StatCard } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { PORTALS } from "@/config/portals";
import { getFactoryOverview } from "@/modules/manufacturing/factory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: PORTALS.factory.name,
  robots: { index: false, follow: false },
};

async function FactoryOverviewContent({ organizationId }: { organizationId: string }) {
  const data = await getFactoryOverview(organizationId);
  if (!data.configured || !data.metrics) {
    return (
      <InlineAlert variant="warning" title="Database Not Configured">
        Connect PostgreSQL to view live factory workspace metrics.
      </InlineAlert>
    );
  }

  const m = data.metrics;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Active Employees" value={m.activeEmployees} />
        <StatCard label="Pending Invitations" value={m.pendingInvitations} />
        <StatCard label="Active Departments" value={m.activeDepartments} />
        <StatCard label="Pending Approvals" value={m.pendingApprovals} />
        <StatCard label="Completed Approvals" value={m.completedApprovals} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Factory Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {data.recentActivity.length === 0 ? (
              <EmptyState
                title="No Activity Recorded"
                description="Administrative and approval actions in this factory will appear here."
              />
            ) : (
              <ul className="divide-y divide-border text-sm">
                {data.recentActivity.map((ev) => (
                  <li key={ev.id} className="flex items-center justify-between py-2.5">
                    <span className="font-mono text-xs">{ev.eventType}</span>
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
            <Link href="/factory/employees">
              <Button variant="outline" fullWidth>
                Manage Employees
              </Button>
            </Link>
            <Link href="/factory/departments">
              <Button variant="outline" fullWidth>
                Manage Departments
              </Button>
            </Link>
            <Link href="/factory/approvals">
              <Button variant="outline" fullWidth>
                Review Approvals
              </Button>
            </Link>
            <Link href="/factory/settings">
              <Button variant="outline" fullWidth>
                Factory Settings
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function FactoryPortalPage() {
  return (
    <FactoryShell
      pageTitle="Overview"
      breadcrumbs={[{ label: "Factory" }, { label: "Overview" }]}
      requiredPermission={PERMISSION_CODES.FACTORY_DASHBOARD_READ}
      allowPendingApproval={true}
    >
      {(ctx) => <FactoryOverviewContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}
