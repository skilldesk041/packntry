import type { Metadata } from "next";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { InlineAlert } from "@/components/feedback/Feedback";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Product Settings — Factory Portal",
  robots: { index: false, follow: false },
};

export default function FactoryProductSettingsPage() {
  return (
    <FactoryShell
      pageTitle="Product Master Settings"
      requiredPermission={PERMISSION_CODES.FACTORY_PRODUCTS_READ}
    >
      {() => (
        <Card>
          <CardHeader>
            <CardTitle>Product Master Defaults</CardTitle>
          </CardHeader>
          <CardContent>
            <InlineAlert variant="info" title="SKU & Capability Defaults">
              Automatic SKU generation uses transactional sequence locking (`SKU-000001+`). Services
              automatically disallow physical inventory tracking.
            </InlineAlert>
          </CardContent>
        </Card>
      )}
    </FactoryShell>
  );
}
