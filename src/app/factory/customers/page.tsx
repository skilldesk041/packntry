import Link from "next/link";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { listCustomers } from "@/modules/manufacturing/crm-service";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

async function CustomersDirectoryContent({
  ctx,
  searchParamsPromise,
}: {
  ctx: FactoryContext;
  searchParamsPromise: Promise<{ search?: string; page?: string }>;
}) {
  const sp = await searchParamsPromise;
  const page = Math.max(1, Number(sp.page || 1) || 1);
  const data = await listCustomers(ctx, { search: sp.search, page, pageSize: 20 });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Authoritative customer master for Packntry manufacturing and commerce.
        </p>
        <div className="flex flex-wrap gap-2">
          {ctx.permissions.has(PERMISSION_CODES.FACTORY_CUSTOMERS_EXPORT) && (
            <a href="/api/factory/customers/export">
              <Button variant="outline" size="sm">
                Export CSV
              </Button>
            </a>
          )}
          {ctx.permissions.has(PERMISSION_CODES.FACTORY_CUSTOMERS_CREATE) && (
            <Link href="/factory/customers/new">
              <Button size="sm">New Customer</Button>
            </Link>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {data.items.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="No Customers Yet"
                description="Create your first customer profile or convert an approved CRM lead."
                action={
                  <Link href="/factory/customers/new">
                    <Button>Create Customer</Button>
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted-surface/60 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Customer / Business</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Terms</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.items.map((c) => (
                    <tr key={c.id} className="hover:bg-muted-surface/30">
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        <Link
                          href={`/factory/customers/${c.id}`}
                          className="text-brand-primary hover:underline"
                        >
                          {c.customerCode}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/factory/customers/${c.id}`}
                          className="font-medium text-foreground hover:text-brand-primary"
                        >
                          {c.businessName || c.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{c.customerType}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {c.mobile || c.email || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{c.paymentTerms}</td>
                      <td className="px-4 py-3">
                        <CrmStatusPill status={c.status} />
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

export default function FactoryCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; page?: string }>;
}) {
  return (
    <FactoryShell
      pageTitle="Customers"
      breadcrumbs={[{ label: "Factory", href: "/factory" }, { label: "Customers" }]}
      requiredPermission={PERMISSION_CODES.FACTORY_CUSTOMERS_READ}
    >
      {(ctx) => <CustomersDirectoryContent ctx={ctx} searchParamsPromise={searchParams} />}
    </FactoryShell>
  );
}
