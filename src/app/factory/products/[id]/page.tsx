import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KeyValueList } from "@/components/data-display/DetailView";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { ProductImageManagerCard } from "@/components/factory/ProductImageManagerCard";
import { PublishProductButton } from "@/components/factory/PublishProductButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatINR } from "@/lib/utils";
import { getProductDetail } from "@/modules/manufacturing/product-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { publicProducts } from "@/server/db/schema";

function slugifyProduct(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 110);
}

export const metadata: Metadata = {
  title: "Product Detail — Factory Portal",
  robots: { index: false, follow: false },
};

async function ProductDetailContent({
  organizationId,
  includeCosts,
  paramsPromise,
}: {
  organizationId: string;
  includeCosts: boolean;
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  const detail = await getProductDetail(organizationId, id, includeCosts);
  if (!detail) notFound();

  const { product, variants } = detail;
  const v = variants[0];
  const publicSlug = slugifyProduct(`${product.name}-${product.productCode}`);
  const db = getDb();
  const [pub] = await db
    .select({ id: publicProducts.id, images: publicProducts.images })
    .from(publicProducts)
    .where(eq(publicProducts.slug, publicSlug))
    .limit(1);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle>{product.name}</CardTitle>
          <PublishProductButton productId={product.id} />
        </CardHeader>
        <CardContent>
          <KeyValueList
            items={[
              { label: "Product Code", value: product.productCode },
              { label: "Type", value: product.productType },
              { label: "Status", value: product.status },
              { label: "HSN / SAC", value: product.hsnSacCode ?? "—" },
              { label: "SKU", value: v?.sku ?? "—" },
              { label: "Retail Price", value: formatINR(v?.retailPrice) },
              {
                label: "Ref Purchase Cost",
                value: includeCosts ? formatINR(v?.referencePurchaseCost) : "Restricted",
              },
            ]}
          />
        </CardContent>
      </Card>

      <ProductImageManagerCard
        productId={product.id}
        productName={product.name}
        publicSlug={publicSlug}
        isPublished={Boolean(pub)}
        initialImages={pub?.images ?? []}
      />
    </div>
  );
}

export default function FactoryProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <FactoryShell
      pageTitle="Product Detail"
      requiredPermission={PERMISSION_CODES.FACTORY_PRODUCTS_READ}
    >
      {(ctx) => (
        <ProductDetailContent
          organizationId={ctx.organizationId}
          includeCosts={ctx.permissions.has(PERMISSION_CODES.FACTORY_PRODUCTS_COST_READ)}
          paramsPromise={params}
        />
      )}
    </FactoryShell>
  );
}
