import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { SuProductsManagerClient } from "@/components/su/SuProductsManagerClient";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatINR } from "@/lib/utils";
import { listAdminCategories, listAdminProducts } from "@/modules/platform/admin-service";

export const metadata: Metadata = {
  title: "Product Publications — Super Admin",
  robots: { index: false, follow: false },
};

async function ProductsAdminContent() {
  const [categories, products] = await Promise.all([listAdminCategories(), listAdminProducts()]);

  return (
    <div className="space-y-6">
      <SuProductsManagerClient
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          status: c.status,
        }))}
      />

      <Card>
        <CardHeader>
          <CardTitle>Public Categories ({categories.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <EmptyState
              title="No Categories Created"
              description="Create public product categories via POST /api/su/products."
            />
          ) : (
            <ul className="divide-y divide-border text-sm">
              {categories.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2">
                  <span>{c.name}</span>
                  <StatusBadge
                    status={c.status === "published" ? "active" : "pending"}
                    label={c.status}
                  />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Product Publications ({products.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {products.length === 0 ? (
            <EmptyState
              title="No Product Publications"
              description="Published products appear on /products and /products/[slug]."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Slug</th>
                    <th className="py-2 pr-4 text-right">Public Price</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-4 font-medium">{p.name}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs">{p.slug}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">
                        {formatINR(p.publicPriceInr)}
                      </td>
                      <td className="py-2.5">
                        <StatusBadge
                          status={p.status === "published" ? "active" : "pending"}
                          label={p.status}
                        />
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

export default function SuperAdminProductsPage() {
  return (
    <SuperAdminShell pageTitle="Product Publications">
      <ProductsAdminContent />
    </SuperAdminShell>
  );
}
