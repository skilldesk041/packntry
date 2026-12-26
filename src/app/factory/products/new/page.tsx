import type { Metadata } from "next";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { ProductCreateForm } from "@/components/factory/ProductCreateForm";
import {
  listMeasurementUnits,
  listProductCategories,
  listTaxMasters,
} from "@/modules/manufacturing/product-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "New Product — Factory Portal",
  robots: { index: false, follow: false },
};

async function NewProductFormLoader({ organizationId }: { organizationId: string }) {
  const [units, categories, taxes] = await Promise.all([
    listMeasurementUnits(organizationId),
    listProductCategories(organizationId),
    listTaxMasters(organizationId),
  ]);

  return (
    <ProductCreateForm
      initialUnits={units.map((u) => ({ id: u.id, code: u.code, name: u.name }))}
      categories={categories.map((c) => ({ id: c.id, name: c.name, code: c.code }))}
      taxes={taxes.map((t) => ({ id: t.id, name: t.name, ratePercent: String(t.ratePercent) }))}
    />
  );
}

export default function NewProductPage() {
  return (
    <FactoryShell
      pageTitle="New Product"
      requiredPermission={PERMISSION_CODES.FACTORY_PRODUCTS_CREATE}
    >
      {(ctx) => <NewProductFormLoader organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}
