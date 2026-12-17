import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, StatCard } from "@/components/ui/Card";
import { getCrmDashboardSummary } from "@/modules/manufacturing/crm-service";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

async function CrmDashboardContent({ ctx }: { ctx: FactoryContext }) {
  const summary = await getCrmDashboardSummary(ctx);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Leads, enquiries, follow-ups, customer pricing, and credit configuration.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/factory/crm/pipeline">
            <Button variant="outline" size="sm">
              Kanban Pipeline
            </Button>
          </Link>
          <Link href="/factory/customers/new">
            <Button size="sm">New Customer</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Customers" value={String(summary.totalCustomers)} />
        <StatCard label="Open Leads" value={String(summary.openLeads)} />
        <StatCard label="Pending Follow-ups" value={String(summary.pendingFollowUps)} />
        <StatCard label="Overdue Follow-ups" value={String(summary.overdueFollowUps)} />
        <StatCard label="New Enquiries" value={String(summary.newEnquiries)} />
        <StatCard label="Qualified Leads" value={String(summary.qualifiedLeads)} />
        <StatCard label="Converted Leads" value={String(summary.convertedLeads)} />
        <StatCard label="Pending Distributors" value={String(summary.pendingDistributors)} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { href: "/factory/crm/leads", title: "Leads", desc: "Manage business opportunities" },
          {
            href: "/factory/crm/enquiries",
            title: "Website Enquiries",
            desc: "Convert enquiries to leads",
          },
          {
            href: "/factory/crm/follow-ups",
            title: "Follow-ups",
            desc: "Scheduled calls & meetings",
          },
          {
            href: "/factory/crm/distributors",
            title: "Distributors",
            desc: "Applications & partners",
          },
          {
            href: "/factory/crm/pricing",
            title: "Customer Pricing",
            desc: "Custom pricing agreements",
          },
          { href: "/factory/crm/credit", title: "Credit Approvals", desc: "Credit limits & terms" },
          {
            href: "/factory/crm/reports",
            title: "CRM Reports",
            desc: "Pipeline & conversion reports",
          },
          {
            href: "/factory/crm/settings",
            title: "CRM Settings",
            desc: "Prefixes, stages & rules",
          },
        ].map((item) => (
          <Link key={item.href} href={item.href}>
            <Card className="h-full transition-colors hover:border-brand-primary">
              <CardHeader>
                <CardTitle className="text-base">{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">{item.desc}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function FactoryCrmDashboardPage() {
  return (
    <FactoryShell
      pageTitle="CRM & Customer Operations"
      breadcrumbs={[{ label: "Factory", href: "/factory" }, { label: "CRM" }]}
      requiredPermission={PERMISSION_CODES.FACTORY_CRM_LEADS_READ}
    >
      {(ctx) => <CrmDashboardContent ctx={ctx} />}
    </FactoryShell>
  );
}
