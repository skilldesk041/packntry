import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import {
  FactoryOrdersClient,
  type FactoryOrderItemRow,
} from "@/components/factory/FactoryOrdersClient";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { marketplaceOrderItems, marketplaceOrders } from "@/server/db/schema";

export const metadata: Metadata = {
  title: "Orders — Factory Portal",
  robots: { index: false, follow: false },
};

async function FactoryOrdersContent({ organizationId }: { organizationId: string }) {
  let rows: FactoryOrderItemRow[] = [];
  try {
    const db = getDb();
    const dbRows = await db
      .select({
        orderItemId: marketplaceOrderItems.id,
        orderNumber: marketplaceOrders.orderNumber,
        productName: marketplaceOrderItems.productNameSnapshot,
        quantity: marketplaceOrderItems.quantity,
        unitPrice: marketplaceOrderItems.unitPriceSnapshot,
        lineTotal: marketplaceOrderItems.lineTotal,
        fulfillmentStatus: marketplaceOrderItems.fulfillmentStatus,
        paymentStatus: marketplaceOrders.paymentStatus,
        createdAt: marketplaceOrders.createdAt,
      })
      .from(marketplaceOrderItems)
      .innerJoin(marketplaceOrders, eq(marketplaceOrderItems.orderId, marketplaceOrders.id))
      .where(eq(marketplaceOrderItems.organizationId, organizationId))
      .orderBy(desc(marketplaceOrders.createdAt))
      .limit(100);

    rows = dbRows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
  } catch {
    rows = [];
  }

  return <FactoryOrdersClient initialOrders={rows} />;
}

export default function FactoryOrdersPage() {
  return (
    <FactoryShell
      pageTitle="Orders & Sales"
      breadcrumbs={[{ label: "Factory", href: "/factory" }, { label: "Orders" }]}
      requiredPermission={PERMISSION_CODES.FACTORY_DASHBOARD_READ}
    >
      {(ctx) => <FactoryOrdersContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}
