import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getServerEnv } from "@/config/env";
import { getOrDefaultHrSettings } from "@/modules/manufacturing/hr-service";
import { getDb } from "@/server/db/client";
import {
  factoryDepartments,
  factoryEmployees,
  factoryProfiles,
  factorySettingsStore,
  hrPayrollRuns,
  manufacturingOrders,
  products,
  securityEvents,
  type FactorySettingDomain,
} from "@/server/db/schema";
import { NotFoundError } from "@/server/errors";

function hasDb(): boolean {
  try {
    return Boolean(getServerEnv().DATABASE_URL);
  } catch {
    return false;
  }
}

export const DEFAULT_DOMAIN_CONFIGS: Record<FactorySettingDomain, Record<string, unknown>> = {
  system: {
    dateFormat: "DD MMM YYYY",
    timeFormat: "12h",
    numberFormat: "en-IN",
    financialYearStart: "april",
    measurementSystem: "metric",
  },
  branding: {
    logoUrl: "",
    coverUrl: "",
    tagline: "",
    accentColor: "#075532",
    invoiceFooter: "",
    termsAndConditions: "",
  },
  production: {
    moPrefix: "MO",
    batchPrefix: "BAT",
    requireQualityCheck: true,
    requireCompletionApproval: false,
    trackWastage: true,
    allowMaterialVariancePct: 5,
  },
  inventory: {
    skuPrefix: "SKU",
    allowNegativeStock: false,
    enableStockReservation: true,
    lowStockThreshold: 20,
    enableBatchTracking: true,
    requireAdjustmentApproval: true,
  },
  sales_purchase: {
    salesOrderPrefix: "SO",
    invoicePrefix: "INV",
    quotationPrefix: "QTN",
    poPrefix: "PO",
    grnPrefix: "GRN",
    defaultPaymentTermsDays: 15,
    requirePoApproval: true,
  },
  marketplace: {
    publicVisible: true,
    acceptRetailOrders: true,
    acceptWholesaleOrders: true,
    acceptQuoteRequests: true,
    acceptCustomManufacturing: false,
    dispatchLeadTimeDays: 3,
    minOrderValueInr: 0,
  },
  finance: {
    taxMode: "exclusive",
    defaultGstRatePct: 18,
    roundingPolicy: "nearest_rupee",
    requireExpenseApproval: true,
    lockClosedPeriods: true,
  },
  notifications: {
    inAppEnabled: true,
    emailEnabled: true,
    lowStockAlerts: true,
    newOrderAlerts: true,
    payrollAlerts: true,
    attendanceAlerts: true,
    securityAlerts: true,
  },
  security: {
    requireMfaForAdmins: false,
    invitationExpiryHours: 72,
    sessionTimeoutHours: 24,
  },
  advanced: {
    factoryPaused: false,
    pauseNewMarketplaceOrders: false,
    pauseNewManufacturingOrders: false,
  },
};

export async function getFactorySettingsCenterData(organizationId: string) {
  if (!hasDb()) {
    return {
      profile: null,
      stats: { employees: 0, products: 0, activeMos: 0, monthlyPayroll: 0 },
      domains: DEFAULT_DOMAIN_CONFIGS,
      versions: {} as Record<string, number>,
      hrSettings: null,
      departments: [] as Array<{ id: string; code: string; name: string; status: string }>,
      auditLogs: [] as Array<{
        id: string;
        eventType: string;
        outcome: string;
        createdAt: string;
      }>,
      migrationPending: false,
    };
  }

  const db = getDb();
  const [profile] = await db
    .select()
    .from(factoryProfiles)
    .where(eq(factoryProfiles.organizationId, organizationId))
    .limit(1);

  const [empCountRow, prodCountRow, moCountRow, departments, hrCfg] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(factoryEmployees)
      .where(eq(factoryEmployees.organizationId, organizationId))
      .then((r) => r[0])
      .catch(() => ({ count: 0 })),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(products)
      .where(eq(products.organizationId, organizationId))
      .then((r) => r[0])
      .catch(() => ({ count: 0 })),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(manufacturingOrders)
      .where(
        and(
          eq(manufacturingOrders.organizationId, organizationId),
          inArray(manufacturingOrders.status, [
            "draft",
            "approved",
            "material_reserved",
            "ready_for_production",
            "in_progress",
            "partially_completed",
          ])
        )
      )
      .then((r) => r[0])
      .catch(() => ({ count: 0 })),
    db
      .select({
        id: factoryDepartments.id,
        code: factoryDepartments.code,
        name: factoryDepartments.name,
        status: factoryDepartments.status,
      })
      .from(factoryDepartments)
      .where(eq(factoryDepartments.organizationId, organizationId))
      .orderBy(asc(factoryDepartments.name))
      .catch(() => []),
    getOrDefaultHrSettings(organizationId),
  ]);

  let monthlyPayroll = 0;
  try {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const [run] = await db
      .select({ totalNetPayable: hrPayrollRuns.totalNetPayable })
      .from(hrPayrollRuns)
      .where(
        and(
          eq(hrPayrollRuns.organizationId, organizationId),
          eq(hrPayrollRuns.periodMonth, currentMonth)
        )
      )
      .limit(1);
    monthlyPayroll = Number(run?.totalNetPayable ?? 0);
  } catch {
    monthlyPayroll = 0;
  }

  const domains: Record<FactorySettingDomain, Record<string, unknown>> = {
    ...DEFAULT_DOMAIN_CONFIGS,
  };
  const versions: Record<string, number> = {};
  let migrationPending = false;

  try {
    const rows = await db
      .select()
      .from(factorySettingsStore)
      .where(eq(factorySettingsStore.organizationId, organizationId));
    for (const row of rows) {
      const defaults = DEFAULT_DOMAIN_CONFIGS[row.domain] ?? {};
      domains[row.domain] = { ...defaults, ...(row.configJson ?? {}) };
      versions[row.domain] = row.version;
    }
  } catch {
    migrationPending = true;
  }

  let auditLogs: Array<{ id: string; eventType: string; outcome: string; createdAt: string }> = [];
  try {
    const logs = await db
      .select({
        id: securityEvents.id,
        eventType: securityEvents.eventType,
        outcome: securityEvents.outcome,
        createdAt: securityEvents.createdAt,
      })
      .from(securityEvents)
      .where(eq(securityEvents.organizationId, organizationId))
      .orderBy(desc(securityEvents.createdAt))
      .limit(20);
    auditLogs = logs.map((l) => ({
      id: l.id,
      eventType: l.eventType,
      outcome: l.outcome,
      createdAt: l.createdAt.toISOString(),
    }));
  } catch {
    auditLogs = [];
  }

  return {
    profile: profile
      ? {
          id: profile.id,
          factoryName: profile.factoryName,
          legalBusinessName: profile.legalBusinessName ?? "",
          employeeCodePrefix: profile.employeeCodePrefix,
          gstin: profile.gstin ?? "",
          pan: profile.pan ?? "",
          currency: profile.currency,
          timezone: profile.timezone,
          locale: profile.locale,
          contactEmail: profile.contactEmail ?? "",
          contactPhone: profile.contactPhone ?? "",
          address: profile.address ?? "",
          status: profile.status,
          createdAt: profile.createdAt.toISOString(),
          updatedAt: profile.updatedAt.toISOString(),
        }
      : null,
    stats: {
      employees: empCountRow?.count ?? 0,
      products: prodCountRow?.count ?? 0,
      activeMos: moCountRow?.count ?? 0,
      monthlyPayroll,
    },
    domains,
    versions,
    hrSettings: hrCfg,
    departments,
    auditLogs,
    migrationPending,
  };
}

export async function saveGeneralFactorySettings(
  organizationId: string,
  input: {
    factoryName: string;
    legalBusinessName?: string;
    employeeCodePrefix: string;
    gstin?: string;
    pan?: string;
    currency: string;
    timezone: string;
    locale: string;
    contactEmail?: string;
    contactPhone?: string;
    address?: string;
  }
) {
  const db = getDb();
  const [updated] = await db
    .update(factoryProfiles)
    .set({
      factoryName: input.factoryName,
      legalBusinessName: input.legalBusinessName?.trim() || null,
      employeeCodePrefix: input.employeeCodePrefix.toUpperCase(),
      gstin: input.gstin?.trim().toUpperCase() || null,
      pan: input.pan?.trim().toUpperCase() || null,
      currency: input.currency.toUpperCase(),
      timezone: input.timezone,
      locale: input.locale,
      contactEmail: input.contactEmail?.trim() || null,
      contactPhone: input.contactPhone?.trim() || null,
      address: input.address?.trim() || null,
      updatedAt: new Date(),
    })
    .where(eq(factoryProfiles.organizationId, organizationId))
    .returning();

  if (!updated) throw new NotFoundError("Factory profile not found.");

  revalidatePath("/factory/settings");
  revalidatePath("/factory");
  return updated;
}

export async function saveFactorySettingDomain(
  organizationId: string,
  actorUserId: string,
  domain: FactorySettingDomain,
  config: Record<string, unknown>
) {
  const db = getDb();
  const defaults = DEFAULT_DOMAIN_CONFIGS[domain] ?? {};
  const sanitized = { ...defaults, ...config };

  const [existing] = await db
    .select({ id: factorySettingsStore.id, version: factorySettingsStore.version })
    .from(factorySettingsStore)
    .where(
      and(
        eq(factorySettingsStore.organizationId, organizationId),
        eq(factorySettingsStore.domain, domain)
      )
    )
    .limit(1);

  const nextVersion = (existing?.version ?? 0) + 1;

  const [saved] = await db
    .insert(factorySettingsStore)
    .values({
      organizationId,
      domain,
      configJson: sanitized,
      version: nextVersion,
      updatedByUserId: actorUserId,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [factorySettingsStore.organizationId, factorySettingsStore.domain],
      set: {
        configJson: sanitized,
        version: nextVersion,
        updatedByUserId: actorUserId,
        updatedAt: new Date(),
      },
    })
    .returning();

  revalidatePath("/factory/settings");
  return saved;
}
