import type { Metadata } from "next";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { InlineAlert } from "@/components/feedback/Feedback";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Packaging Configuration — Factory Portal",
  robots: { index: false, follow: false },
};

export default function FactoryProductPackagingPage() {
  return (
    <FactoryShell
      pageTitle="Packaging Configuration"
      requiredPermission={PERMISSION_CODES.FACTORY_PRODUCTS_READ}
    >
      {() => (
        <Card>
          <CardHeader>
            <CardTitle>Product Packaging Conversions</CardTitle>
          </CardHeader>
          <CardContent>
            <InlineAlert variant="info" title="Variant-Level Packaging">
              Product-specific packaging units (e.g., Packet, Carton) map directly to each
              variant&apos;s authoritative base unit via `manufacturing.product_packaging`.
            </InlineAlert>
          </CardContent>
        </Card>
      )}
    </FactoryShell>
  );
}
