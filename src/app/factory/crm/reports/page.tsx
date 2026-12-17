import Link from "next/link";
import { KeyValueList } from "@/components/data-display/DetailView";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getCrmDashboardSummary } from "@/modules/manufacturing/crm-service";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

async function CrmReportsContent({ ctx }: { ctx: FactoryContext }) {
  const summary = await getCrmDashboardSummary(ctx);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Operational counts derived strictly from persisted customer, lead, and follow-up records.
        </p>
        <Link href="/factory/crm">
          <Button variant="outline" size="sm">
            Back to CRM
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Customer Classification Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <KeyValueList
              items={[
                { label: "Total Customers", value: String(summary.totalCustomers) },
                { label: "Active Customers", value: String(summary.activeCustomers) },
                { label: "Retail (B2C) Customers", value: String(summary.retailCustomers) },
                { label: "Wholesale Buyers", value: String(summary.wholesaleCustomers) },
                { label: "Approved Distributors", value: String(summary.approvedDistributors) },
              ]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Lead &amp; Follow-up Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <KeyValueList
              items={[
                { label: "Open Leads", value: String(summary.openLeads) },
                { label: "Qualified Leads", value: String(summary.qualifiedLeads) },
                { label: "Converted Leads", value: String(summary.convertedLeads) },
                { label: "Pending Follow-ups", value: String(summary.pendingFollowUps) },
                { label: "Overdue Follow-ups", value: String(summary.overdueFollowUps) },
                {
                  label: "Sales Revenue",
                  value: "Unavailable (awaiting sales & invoicing modules)",
                },
              ]}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function FactoryCrmReportsPage() {
  return (
    <FactoryShell
      pageTitle="CRM Reports"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "CRM", href: "/factory/crm" },
        { label: "Reports" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_CRM_REPORTS_READ}
    >
      {(ctx) => <CrmReportsContent ctx={ctx} />}
    </FactoryShell>
  );
}
