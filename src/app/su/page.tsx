import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, InlineAlert } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, StatCard } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatINR } from "@/lib/utils";
import { getSuperAdminOverview } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Super Admin Overview",
  robots: { index: false, follow: false },
};

function HorizontalBarChart({
  title,
  items,
}: {
  title: string;
  items: { label: string; value: number; colorClass: string }[];
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {items.map((item) => {
          const pct = Math.round((item.value / max) * 100);
          return (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">{item.label}</span>
                <span className="font-mono font-semibold tabular-nums text-muted-foreground">
                  {item.value}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted-surface">
                <div
                  className={`h-full rounded-full transition-all ${item.colorClass}`}
                  style={{ width: `${Math.max(item.value > 0 ? 4 : 0, pct)}%` }}
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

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
  const activeRatio = m.totalUsers > 0 ? Math.round((m.activeUsers / m.totalUsers) * 100) : 0;
  const circumference = 2 * Math.PI * 36;
  const strokeDashoffset = circumference - (activeRatio / 100) * circumference;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Users" value={m.totalUsers} />
        <StatCard label="Active Users" value={m.activeUsers} />
        <StatCard label="Published Products" value={m.publishedProducts} />
        <StatCard label="Captured Revenue" value={formatINR(m.capturedRevenue.toFixed(2))} />
        <StatCard label="Organizations" value={m.totalOrganizations} />
        <StatCard label="Pending Enquiries" value={m.pendingEnquiries} />
        <StatCard label="Pending Distributors" value={m.pendingDistributors} />
        <StatCard label="Total Payment Txns" value={m.totalPayments} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <HorizontalBarChart
          title="Platform Activity Breakdown"
          items={[
            { label: "Total Users", value: m.totalUsers, colorClass: "bg-brand-primary" },
            {
              label: "Published Products",
              value: m.publishedProducts,
              colorClass: "bg-emerald-500",
            },
            { label: "Organizations", value: m.totalOrganizations, colorClass: "bg-indigo-500" },
            { label: "Pending Enquiries", value: m.pendingEnquiries, colorClass: "bg-amber-500" },
            {
              label: "Distributor Requests",
              value: m.pendingDistributors,
              colorClass: "bg-sky-500",
            },
            { label: "Captured Payments", value: m.capturedPayments, colorClass: "bg-teal-500" },
          ]}
        />

        <HorizontalBarChart
          title="Payment Pipeline"
          items={[
            { label: "Captured", value: m.capturedPayments, colorClass: "bg-emerald-600" },
            { label: "Pending", value: m.pendingPayments, colorClass: "bg-amber-500" },
            { label: "Failed", value: m.failedPayments, colorClass: "bg-red-500" },
          ]}
        />

        <Card>
          <CardHeader>
            <CardTitle>User Health</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center gap-4 py-2">
            <div className="relative h-28 w-28">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 88 88" aria-hidden="true">
                <circle
                  cx="44"
                  cy="44"
                  r="36"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-muted-surface"
                />
                <circle
                  cx="44"
                  cy="44"
                  r="36"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="text-brand-primary"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold tabular-nums text-foreground">
                  {activeRatio}%
                </span>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Active
                </span>
              </div>
            </div>
            <div className="grid w-full grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg bg-muted-surface p-2">
                <p className="font-bold tabular-nums text-foreground">{m.activeUsers}</p>
                <p className="text-muted-foreground">Active</p>
              </div>
              <div className="rounded-lg bg-muted-surface p-2">
                <p className="font-bold tabular-nums text-foreground">{m.pendingUsers}</p>
                <p className="text-muted-foreground">Pending</p>
              </div>
              <div className="rounded-lg bg-muted-surface p-2">
                <p className="font-bold tabular-nums text-foreground">{m.suspendedUsers}</p>
                <p className="text-muted-foreground">Suspended</p>
              </div>
            </div>
          </CardContent>
        </Card>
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
            <CardTitle>Quick Controls</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Link href="/su/users">
              <Button variant="primary" fullWidth>
                Approve Users &amp; Roles
              </Button>
            </Link>
            <Link href="/su/products">
              <Button variant="outline" fullWidth>
                Manage Products &amp; Categories
              </Button>
            </Link>
            <Link href="/su/integrations">
              <Button variant="outline" fullWidth>
                Configure Razorpay Keys
              </Button>
            </Link>
            <Link href="/su/payments">
              <Button variant="outline" fullWidth>
                Payment Transactions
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
