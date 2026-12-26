import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { ProductCategoryQuickForm } from "@/components/factory/FactoryMasterQuickForms";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { listProductCategories } from "@/modules/manufacturing/product-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Product Categories — Factory Portal",
  robots: { index: false, follow: false },
};

async function CategoriesContent({ organizationId }: { organizationId: string }) {
  const categories = await listProductCategories(organizationId);
  return (
    <div className="space-y-6">
      <ProductCategoryQuickForm />
      <Card>
        <CardHeader>
          <CardTitle>Product Categories</CardTitle>
        </CardHeader>
        <CardContent>
          {categories.length === 0 ? (
            <EmptyState
              title="No Categories Created"
              description="Add product categories above to organize your catalogue."
            />
          ) : (
            <ul className="divide-y divide-border text-sm">
              {categories.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2.5">
                  <span>
                    <span className="font-mono text-xs text-muted-foreground mr-2">{c.code}</span>
                    <span className="font-medium">{c.name}</span>
                  </span>
                  <StatusBadge
                    status={c.status === "active" ? "active" : "inactive"}
                    label={c.status}
                  />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function FactoryProductCategoriesPage() {
  return (
    <FactoryShell
      pageTitle="Product Categories"
      requiredPermission={PERMISSION_CODES.FACTORY_PRODUCTS_READ}
    >
      {(ctx) => <CategoriesContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}
