import type { Metadata } from "next";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { InlineAlert } from "@/components/feedback/Feedback";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Bulk Product Import — Factory Portal",
  robots: { index: false, follow: false },
};

export default function FactoryProductImportPage() {
  return (
    <FactoryShell
      pageTitle="Bulk Product Import"
      requiredPermission={PERMISSION_CODES.FACTORY_PRODUCTS_IMPORT}
    >
      {() => (
        <Card>
          <CardHeader>
            <CardTitle>Controlled Product Import &amp; Export</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <InlineAlert variant="info" title="Batch Import & Safe CSV Export">
              Validated batches (1–500 rows) import transactionally via `POST
              /api/factory/products/import`. Permission-controlled CSV export is available at `GET
              /api/factory/products/export` with formula-injection protection.
            </InlineAlert>
          </CardContent>
        </Card>
      )}
    </FactoryShell>
  );
}
