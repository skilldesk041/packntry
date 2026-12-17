import type { Metadata } from "next";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { InlineAlert } from "@/components/feedback/Feedback";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Product Pricing — Factory Portal",
  robots: { index: false, follow: false },
};

export default function FactoryProductPricingPage() {
  return (
    <FactoryShell
      pageTitle="Pricing Configuration"
      requiredPermission={PERMISSION_CODES.FACTORY_PRODUCTS_PRICING_READ}
    >
      {() => (
        <Card>
          <CardHeader>
            <CardTitle>Pricing &amp; Price History</CardTitle>
          </CardHeader>
          <CardContent>
            <InlineAlert variant="info" title="Exact Decimal Pricing">
              Retail, wholesale, minimum selling prices, and reference costs are managed via `POST
              /api/factory/products/pricing` with automatic `product_price_history` tracking.
            </InlineAlert>
          </CardContent>
        </Card>
      )}
    </FactoryShell>
  );
}
