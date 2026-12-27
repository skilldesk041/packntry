import type { Metadata } from "next";
import { Suspense } from "react";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { ProductsCatalogClient } from "@/components/factory/ProductsCatalogClient";
import { getProductsCatalogData } from "@/modules/manufacturing/products-catalog-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Products & Catalog — Factory Portal",
  robots: { index: false, follow: false },
};

type ProductsSearchParams = {
  search?: string;
  categoryId?: string;
  productType?: string;
  status?: string;
  marketplace?: string;
  sort?: string;
  page?: string;
};

async function ProductsCatalogContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<ProductsSearchParams>;
}) {
  const params = await searchParamsPromise;
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  return (
    <FactoryShell
      pageTitle="Products & Catalog"
      breadcrumbs={[{ label: "Factory Portal", href: "/factory" }, { label: "Products & Catalog" }]}
      requiredPermission={PERMISSION_CODES.FACTORY_PRODUCTS_READ}
    >
      {async (ctx) => {
        const includeCosts = ctx.permissions.has(PERMISSION_CODES.FACTORY_PRODUCTS_COST_READ);
        const data = await getProductsCatalogData(ctx.organizationId, {
          search: params.search,
          categoryId: params.categoryId,
          productType: params.productType,
          status: params.status,
          marketplace: params.marketplace,
          sort: params.sort ?? "newest",
          page,
          pageSize: 15,
          includeCosts,
        });
        return (
          <ProductsCatalogClient
            data={data}
            search={params.search ?? ""}
            categoryId={params.categoryId ?? ""}
            productType={params.productType ?? ""}
            status={params.status ?? ""}
            marketplace={params.marketplace ?? ""}
            sort={params.sort ?? "newest"}
          />
        );
      }}
    </FactoryShell>
  );
}

export default function FactoryProductsPage({
  searchParams,
}: {
  searchParams: Promise<ProductsSearchParams>;
}) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted-surface" />}>
      <ProductsCatalogContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
