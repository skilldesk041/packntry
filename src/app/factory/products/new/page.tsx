import type { Metadata } from "next";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { InlineAlert } from "@/components/feedback/Feedback";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "New Product — Factory Portal",
  robots: { index: false, follow: false },
};

export default function NewProductPage() {
  return (
    <FactoryShell
      pageTitle="New Product"
      requiredPermission={PERMISSION_CODES.FACTORY_PRODUCTS_CREATE}
    >
      {() => (
        <Card>
          <CardHeader>
            <CardTitle>Create Product Master Record</CardTitle>
          </CardHeader>
          <CardContent>
            <InlineAlert variant="info" title="API Endpoint Ready">
              Products are created with capability validation and concurrency-safe SKU generation
              via `POST /api/factory/products` (`kind: &quot;create&quot;`). Configure measurement
              units first at `/factory/products/units`.
            </InlineAlert>
          </CardContent>
        </Card>
      )}
    </FactoryShell>
  );
}
