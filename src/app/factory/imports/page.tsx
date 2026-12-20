import { FactoryShell } from "@/components/factory/FactoryShell";
import { BulkImportClient } from "@/components/factory/OnboardingClients";
import { listImportBatches } from "@/modules/manufacturing/onboarding-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function FactoryImportsPage() {
  return (
    <FactoryShell
      pageTitle="Excel & CSV Bulk Import Center"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Setup & Readiness", href: "/factory/setup" },
        { label: "Bulk Import Center" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PRODUCTS_READ}
    >
      {async (ctx) => {
        const batches = await listImportBatches(ctx);
        return <BulkImportClient initialBatches={batches} />;
      }}
    </FactoryShell>
  );
}
