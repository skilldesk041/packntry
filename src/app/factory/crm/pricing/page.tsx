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
import { customerPricingAgreements } from "@/server/db/schema";

async function PricingContent({ ctx }: { ctx: FactoryContext }) {
  const db = getDb();
  const items = await db
    .select()
    .from(customerPricingAgreements)
    .where(eq(customerPricingAgreements.organizationId, ctx.organizationId))
    .orderBy(desc(customerPricingAgreements.createdAt))
    .limit(50);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Customer-specific product and variant pricing rules with immutable history.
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
                title="No Customer Pricing Agreements"
                description="Create customer-specific pricing rules via /api/factory/crm/pricing without overwriting global Product Master prices."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted-surface/60 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Mode</th>
                    <th className="px-4 py-3">Rate / Discount</th>
                    <th className="px-4 py-3">Unit</th>
                    <th className="px-4 py-3">Min Qty</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 text-xs font-semibold">{a.pricingMode}</td>
                      <td className="px-4 py-3 tabular-nums text-xs">
                        {a.unitPriceInr || a.discountValue || "0"}
                      </td>
                      <td className="px-4 py-3 text-xs">{a.unitCode}</td>
                      <td className="px-4 py-3 tabular-nums text-xs">{a.minQuantity}</td>
                      <td className="px-4 py-3">
                        <CrmStatusPill status={a.isActive ? "active" : "inactive"} />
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

export default function FactoryCrmPricingPage() {
  return (
    <FactoryShell
      pageTitle="Customer Pricing Agreements"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "CRM", href: "/factory/crm" },
        { label: "Pricing" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_CRM_PRICING_READ}
    >
      {(ctx) => <PricingContent ctx={ctx} />}
    </FactoryShell>
  );
}
