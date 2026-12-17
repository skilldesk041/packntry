import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/Feedback";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatINR } from "@/lib/utils";
import { listProducts } from "@/modules/manufacturing/product-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Product Master — Factory Portal",
  robots: { index: false, follow: false },
};

async function ProductsListContent({
  organizationId,
  includeCosts,
}: {
  organizationId: string;
  includeCosts: boolean;
}) {
  const result = await listProducts(organizationId, { includeCosts });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-xs">
          <Link href="/factory/products/categories" className="underline text-brand-primary">
            Categories
          </Link>
          <Link href="/factory/products/units" className="underline text-brand-primary">
            Units
          </Link>
          <Link href="/factory/products/attributes" className="underline text-brand-primary">
            Attributes
          </Link>
          <Link href="/factory/products/pricing" className="underline text-brand-primary">
            Pricing
          </Link>
          <Link href="/factory/products/taxes" className="underline text-brand-primary">
            Taxes &amp; HSN
          </Link>
          <Link href="/factory/products/import" className="underline text-brand-primary">
            Bulk Import
          </Link>
        </div>
        <Link href="/factory/products/new">
          <Button size="sm">New Product</Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Product Master</CardTitle>
        </CardHeader>
        <CardContent>
          {result.items.length === 0 ? (
            <EmptyState
              title="No Products Created"
              description="Create raw materials, semi-finished goods, finished paper products, or packaging items."
              action={
                <Link href="/factory/products/new">
                  <Button>Create First Product</Button>
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">SKU</th>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Unit</th>
                    <th className="py-2 pr-4 text-right">Retail Price</th>
                    {includeCosts && <th className="py-2 pr-4 text-right">Ref Cost</th>}
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {result.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs">{item.sku}</td>
                      <td className="py-2.5 pr-4 font-medium">{item.name}</td>
                      <td className="py-2.5 pr-4">{item.productType}</td>
                      <td className="py-2.5 pr-4">{item.unitCode}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">
                        {formatINR(item.retailPrice)}
                      </td>
                      {includeCosts && (
                        <td className="py-2.5 pr-4 text-right tabular-nums">
                          {formatINR(item.referencePurchaseCost)}
                        </td>
                      )}
                      <td className="py-2.5 pr-4">
                        <StatusBadge
                          status={item.status === "active" ? "active" : "pending"}
                          label={item.status}
                        />
                      </td>
                      <td className="py-2.5">
                        <Link
                          href={`/factory/products/${item.id}`}
                          className="text-brand-primary hover:underline"
                        >
                          View →
                        </Link>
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

export default function FactoryProductsPage() {
  return (
    <FactoryShell pageTitle="Products" requiredPermission={PERMISSION_CODES.FACTORY_PRODUCTS_READ}>
      {(ctx) => (
        <ProductsListContent
          organizationId={ctx.organizationId}
          includeCosts={ctx.permissions.has(PERMISSION_CODES.FACTORY_PRODUCTS_COST_READ)}
        />
      )}
    </FactoryShell>
  );
}
