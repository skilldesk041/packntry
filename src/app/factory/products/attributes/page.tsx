import type { Metadata } from "next";
import { EmptyState } from "@/components/feedback/Feedback";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { listProductAttributes } from "@/modules/manufacturing/product-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Product Attributes — Factory Portal",
  robots: { index: false, follow: false },
};

async function AttributesContent({ organizationId }: { organizationId: string }) {
  const attrs = await listProductAttributes(organizationId);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Product Attributes</CardTitle>
      </CardHeader>
      <CardContent>
        {attrs.length === 0 ? (
          <EmptyState
            title="No Attributes Configured"
            description="Configure attributes such as Capacity, GSM, Coating, and Size."
          />
        ) : (
          <ul className="divide-y divide-border text-sm">
            {attrs.map((a) => (
              <li key={a.id} className="flex items-center justify-between py-2.5">
                <span className="font-medium">{a.name}</span>
                <span className="font-mono text-xs text-muted-foreground">{a.dataType}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export default function FactoryProductAttributesPage() {
  return (
    <FactoryShell
      pageTitle="Product Attributes"
      requiredPermission={PERMISSION_CODES.FACTORY_PRODUCTS_READ}
    >
      {(ctx) => <AttributesContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}
