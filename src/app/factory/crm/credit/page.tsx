import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { customerCreditRequests } from "@/server/db/schema";

async function CreditContent({ ctx }: { ctx: FactoryContext }) {
  const db = getDb();
  const items = await db
    .select()
    .from(customerCreditRequests)
    .where(eq(customerCreditRequests.organizationId, ctx.organizationId))
    .orderBy(desc(customerCreditRequests.createdAt))
    .limit(50);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Independent approval queue for customer credit limits and payment terms.
        </p>
        <Link href="/factory/crm">
          <Button variant="outline" size="sm">
            Back to CRM
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          {items.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="No Credit Requests"
                description="Credit limit requests require independent approval before taking effect."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted-surface/60 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Previous Limit</th>
                    <th className="px-4 py-3">Requested Limit</th>
                    <th className="px-4 py-3">Payment Terms</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 tabular-nums text-xs">INR {r.previousLimitInr}</td>
                      <td className="px-4 py-3 tabular-nums text-xs font-semibold">
                        INR {r.requestedLimitInr}
                      </td>
                      <td className="px-4 py-3 text-xs">{r.paymentTerms}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{r.reason}</td>
                      <td className="px-4 py-3">
                        <CrmStatusPill status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function FactoryCrmCreditPage() {
  return (
    <FactoryShell
      pageTitle="Credit Approvals"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "CRM", href: "/factory/crm" },
        { label: "Credit" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_CRM_CREDIT_READ}
    >
      {(ctx) => <CreditContent ctx={ctx} />}
    </FactoryShell>
  );
}
