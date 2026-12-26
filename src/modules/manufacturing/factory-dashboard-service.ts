import "server-only";
import { and, count, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { getServerEnv } from "@/config/env";
import { getDb } from "@/server/db/client";
import {
  factoryProfiles,
  fulfillmentOrders,
  inventoryBalances,
  inventoryItems,
  invoices,
  manufacturingOrders,
  marketplaceOrderItems,
  marketplaceOrders,
  products,
  shipments,
} from "@/server/db/schema";

function hasDb(): boolean {
  try {
    return Boolean(getServerEnv().DATABASE_URL);
  } catch {
    return false;
  }
}

export type DashboardRange = "7" | "30" | "90";

export interface FactoryDashboardData {
  configured: boolean;
  range: DashboardRange;
  factoryProfile: {
    factoryName: string;
    businessCategory: string;
    isVerified: boolean;
    employeeCodePrefix: string;
  };
  kpis: {
    totalOrders: number;
    inProduction: number;
    readyToDispatch: number;
    delivered: number;
    totalSalesInr: number;
    totalProducts: number;
    lowStockCount: number;
  };
  todaySummary: {
    newOrders: number;
    manufacturing: number;
    dispatched: number;
    todaySalesInr: number;
  };
  pipeline: {
    received: number;
    inProduction: number;
    packed: number;
    dispatched: number;
    delivered: number;
  };
  trend: Array<{
    date: string;
    label: string;
    salesInr: number;
    orders: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerLabel: string;
    amountInr: number;
    itemsCount: number;
    status: string;
    paymentStatus: string;
    createdAt: string;
  }>;
  productionItems: Array<{
    id: string;
    orderNumber: string;
    productName: string;
    plannedQty: number;
    completedQty: number;
    progressPercent: number;
    status: string;
  }>;
  inventoryAlerts: Array<{
    id: string;
    itemName: string;
    sku: string;
    availableQty: number;
    reorderLevel: number;
    severity: "critical" | "low";
  }>;
}

export async function getFactoryDashboardData(
  organizationId: string,
  organizationName: string,
  range: DashboardRange = "30"
): Promise<FactoryDashboardData> {
  const defaultProfile = {
    factoryName: organizationName,
    businessCategory: "Manufacturing & Packaging",
    isVerified: true,
    employeeCodePrefix: "FAC",
  };

  if (!hasDb()) {
    return {
      configured: false,
      range,
      factoryProfile: defaultProfile,
      kpis: {
        totalOrders: 0,
        inProduction: 0,
        readyToDispatch: 0,
        delivered: 0,
        totalSalesInr: 0,
        totalProducts: 0,
        lowStockCount: 0,
      },
      todaySummary: { newOrders: 0, manufacturing: 0, dispatched: 0, todaySalesInr: 0 },
      pipeline: { received: 0, inProduction: 0, packed: 0, dispatched: 0, delivered: 0 },
      trend: [],
      recentOrders: [],
      productionItems: [],
      inventoryAlerts: [],
    };
  }

  const db = getDb();
  const days = range === "7" ? 7 : range === "90" ? 90 : 30;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    profileRows,
    productCountRows,
    moStatusRows,
    moActiveRows,
    fulfillmentStatusRows,
    shipmentDeliveredRows,
    shipmentDispatchedTodayRows,
    invoiceSumRows,
    invoiceTodayRows,
    invoiceTrendRows,
    inventoryAlertRows,
  ] = await Promise.all([
    db
      .select({
        factoryName: factoryProfiles.factoryName,
        employeeCodePrefix: factoryProfiles.employeeCodePrefix,
        gstin: factoryProfiles.gstin,
      })
      .from(factoryProfiles)
      .where(eq(factoryProfiles.organizationId, organizationId))
      .limit(1),
    db
      .select({ total: count() })
      .from(products)
      .where(and(eq(products.organizationId, organizationId), eq(products.status, "active"))),
    db
      .select({ status: manufacturingOrders.status, total: count() })
      .from(manufacturingOrders)
      .where(eq(manufacturingOrders.organizationId, organizationId))
      .groupBy(manufacturingOrders.status),
    db
      .select({
        id: manufacturingOrders.id,
        orderNumber: manufacturingOrders.moNumber,
        productName: products.name,
        plannedQty: manufacturingOrders.plannedQuantity,
        completedQty: manufacturingOrders.actualProducedQuantity,
        status: manufacturingOrders.status,
      })
      .from(manufacturingOrders)
      .innerJoin(products, eq(manufacturingOrders.productId, products.id))
      .where(
        and(
          eq(manufacturingOrders.organizationId, organizationId),
          inArray(manufacturingOrders.status, [
            "approved",
            "material_reserved",
            "ready_for_production",
            "in_progress",
            "partially_completed",
            "quality_inspection",
            "on_hold",
            "rework_required",
          ])
        )
      )
      .orderBy(desc(manufacturingOrders.updatedAt))
      .limit(5),
    db
      .select({ status: fulfillmentOrders.status, total: count() })
      .from(fulfillmentOrders)
      .where(eq(fulfillmentOrders.organizationId, organizationId))
      .groupBy(fulfillmentOrders.status),
    db
      .select({ total: count() })
      .from(shipments)
      .where(and(eq(shipments.organizationId, organizationId), eq(shipments.status, "delivered"))),
    db
      .select({ total: count() })
      .from(shipments)
      .where(
        and(
          eq(shipments.organizationId, organizationId),
          gte(shipments.createdAt, startOfToday),
          inArray(shipments.status, ["picked_up", "in_transit", "out_for_delivery", "delivered"])
        )
      ),
    db
      .select({
        totalSales: sql<string>`COALESCE(SUM(${invoices.totalAmount}), 0)`,
        totalCount: count(),
      })
      .from(invoices)
      .where(and(eq(invoices.organizationId, organizationId), eq(invoices.status, "issued"))),
    db
      .select({
        todaySales: sql<string>`COALESCE(SUM(${invoices.totalAmount}), 0)`,
        todayCount: count(),
      })
      .from(invoices)
      .where(
        and(
          eq(invoices.organizationId, organizationId),
          eq(invoices.status, "issued"),
          gte(invoices.createdAt, startOfToday)
        )
      ),
    db
      .select({
        day: sql<string>`TO_CHAR(${invoices.createdAt}::date, 'YYYY-MM-DD')`,
        sales: sql<string>`COALESCE(SUM(${invoices.totalAmount}), 0)`,
        orders: count(),
      })
      .from(invoices)
      .where(
        and(
          eq(invoices.organizationId, organizationId),
          eq(invoices.status, "issued"),
          gte(invoices.createdAt, startDate)
        )
      )
      .groupBy(sql`${invoices.createdAt}::date`)
      .orderBy(sql`${invoices.createdAt}::date`),
    db
      .select({
        id: inventoryItems.id,
        itemName: products.name,
        sku: inventoryItems.sku,
        availableQty: inventoryBalances.availableQuantity,
        reorderLevel: inventoryItems.reorderLevel,
      })
      .from(inventoryBalances)
      .innerJoin(inventoryItems, eq(inventoryBalances.inventoryItemId, inventoryItems.id))
      .innerJoin(products, eq(inventoryItems.productId, products.id))
      .where(
        and(
          eq(inventoryBalances.organizationId, organizationId),
          lte(inventoryBalances.availableQuantity, inventoryItems.reorderLevel)
        )
      )
      .orderBy(inventoryBalances.availableQuantity)
      .limit(6),
  ]);

  // Marketplace orders scoped strictly to this factory's organizationId
  let recentOrders: FactoryDashboardData["recentOrders"] = [];
  let marketplaceOrdersCount = 0;
  let marketplaceTodayOrders = 0;
  let marketplaceSalesInr = 0;

  try {
    const [mktItems, mktStats] = await Promise.all([
      db
        .select({
          id: marketplaceOrders.id,
          orderNumber: marketplaceOrders.orderNumber,
          status: marketplaceOrderItems.fulfillmentStatus,
          paymentStatus: marketplaceOrders.paymentStatus,
          lineTotal: marketplaceOrderItems.lineTotal,
          quantity: marketplaceOrderItems.quantity,
          createdAt: marketplaceOrders.createdAt,
        })
        .from(marketplaceOrderItems)
        .innerJoin(marketplaceOrders, eq(marketplaceOrderItems.orderId, marketplaceOrders.id))
        .where(eq(marketplaceOrderItems.organizationId, organizationId))
        .orderBy(desc(marketplaceOrders.createdAt))
        .limit(6),
      db
        .select({
          total: count(),
          sales: sql<string>`COALESCE(SUM(${marketplaceOrderItems.lineTotal}), 0)`,
        })
        .from(marketplaceOrderItems)
        .where(eq(marketplaceOrderItems.organizationId, organizationId)),
    ]);

    marketplaceOrdersCount = Number(mktStats[0]?.total ?? 0);
    marketplaceSalesInr = Number(mktStats[0]?.sales ?? 0);
    marketplaceTodayOrders = mktItems.filter((i) => i.createdAt >= startOfToday).length;

    recentOrders = mktItems.map((row) => ({
      id: row.id,
      orderNumber: row.orderNumber,
      customerLabel: "Marketplace Customer",
      amountInr: Number(row.lineTotal),
      itemsCount: row.quantity,
      status: row.status,
      paymentStatus: row.paymentStatus,
      createdAt: row.createdAt.toISOString(),
    }));
  } catch {
    // Migration 0016 may not be applied yet; show fulfillment_orders below if available.
  }

  if (recentOrders.length === 0) {
    const fRows = await db
      .select({
        id: fulfillmentOrders.id,
        orderNumber: fulfillmentOrders.fulfillmentNumber,
        status: fulfillmentOrders.status,
        createdAt: fulfillmentOrders.createdAt,
      })
      .from(fulfillmentOrders)
      .where(eq(fulfillmentOrders.organizationId, organizationId))
      .orderBy(desc(fulfillmentOrders.createdAt))
      .limit(6);

    recentOrders = fRows.map((row) => ({
      id: row.id,
      orderNumber: row.orderNumber,
      customerLabel: "Fulfillment Order",
      amountInr: 0,
      itemsCount: 1,
      status: row.status,
      paymentStatus: "confirmed",
      createdAt: row.createdAt.toISOString(),
    }));
  }

  const moCountByStatus = new Map(moStatusRows.map((r) => [r.status, Number(r.total)]));
  const fCountByStatus = new Map(fulfillmentStatusRows.map((r) => [r.status, Number(r.total)]));

  const inProduction =
    (moCountByStatus.get("approved") ?? 0) +
    (moCountByStatus.get("material_reserved") ?? 0) +
    (moCountByStatus.get("ready_for_production") ?? 0) +
    (moCountByStatus.get("in_progress") ?? 0) +
    (moCountByStatus.get("partially_completed") ?? 0) +
    (moCountByStatus.get("quality_inspection") ?? 0) +
    (moCountByStatus.get("on_hold") ?? 0) +
    (moCountByStatus.get("rework_required") ?? 0);

  const packed =
    (fCountByStatus.get("packed") ?? 0) + (fCountByStatus.get("verification_pending") ?? 0);
  const readyToDispatch = packed;
  const dispatched = Number(shipmentDispatchedTodayRows[0]?.total ?? 0);
  const delivered = Number(shipmentDeliveredRows[0]?.total ?? 0);

  const fulfillmentTotal = fulfillmentStatusRows.reduce((acc, r) => acc + Number(r.total), 0);
  const totalOrders = marketplaceOrdersCount > 0 ? marketplaceOrdersCount : fulfillmentTotal;
  const invoiceSales = Number(invoiceSumRows[0]?.totalSales ?? 0);
  const totalSalesInr = invoiceSales > 0 ? invoiceSales : marketplaceSalesInr;

  const profile = profileRows[0];

  return {
    configured: true,
    range,
    factoryProfile: {
      factoryName: profile?.factoryName ?? organizationName,
      businessCategory: "Manufacturing & Eco-friendly Packaging",
      isVerified: Boolean(profile?.gstin),
      employeeCodePrefix: profile?.employeeCodePrefix ?? "FAC",
    },
    kpis: {
      totalOrders,
      inProduction,
      readyToDispatch,
      delivered,
      totalSalesInr,
      totalProducts: Number(productCountRows[0]?.total ?? 0),
      lowStockCount: inventoryAlertRows.length,
    },
    todaySummary: {
      newOrders: Math.max(marketplaceTodayOrders, Number(invoiceTodayRows[0]?.todayCount ?? 0)),
      manufacturing: inProduction,
      dispatched: Number(shipmentDispatchedTodayRows[0]?.total ?? 0),
      todaySalesInr: Number(invoiceTodayRows[0]?.todaySales ?? 0),
    },
    pipeline: {
      received: totalOrders,
      inProduction,
      packed,
      dispatched: readyToDispatch + dispatched,
      delivered,
    },
    trend: invoiceTrendRows.map((row) => ({
      date: row.day,
      label: row.day.slice(5),
      salesInr: Number(row.sales),
      orders: Number(row.orders),
    })),
    recentOrders,
    productionItems: moActiveRows.map((mo) => {
      const planned = Number(mo.plannedQty ?? 0);
      const completed = Number(mo.completedQty ?? 0);
      const progressPercent =
        planned > 0 ? Math.min(100, Math.round((completed / planned) * 100)) : 0;
      return {
        id: mo.id,
        orderNumber: mo.orderNumber,
        productName: mo.productName,
        plannedQty: planned,
        completedQty: completed,
        progressPercent,
        status: mo.status,
      };
    }),
    inventoryAlerts: inventoryAlertRows.map((item) => {
      const available = Number(item.availableQty ?? 0);
      const reorder = Number(item.reorderLevel ?? 0);
      return {
        id: item.id,
        itemName: item.itemName,
        sku: item.sku,
        availableQty: available,
        reorderLevel: reorder,
        severity: available <= 0 ? "critical" : "low",
      };
    }),
  };
}
