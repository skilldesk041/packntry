import "server-only";
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  isFollowUpOverdue,
  isValidLeadStageTransition,
  validateGstinFormat,
} from "@/modules/manufacturing/crm-math";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import { sanitizeCsvCell } from "@/modules/manufacturing/product-math";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import {
  crmCommunications,
  crmFollowUps,
  crmLeadStageHistory,
  crmLeads,
  customerAddresses,
  customerContacts,
  customerCreditRequests,
  customerPricingAgreements,
  customerPricingHistory,
  customers,
  distributorApplications,
  factoryEmployees,
  factoryProfiles,
  products,
  publicEnquiries,
  type CustomerStatus,
  type CustomerType,
  type LeadStage,
} from "@/server/db/schema";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import {
  convertEnquiryToLeadSchema,
  convertLeadToCustomerSchema,
  createCommunicationSchema,
  createCustomerPricingSchema,
  createCustomerSchema,
  createFollowUpSchema,
  createLeadSchema,
  creditRequestSchema,
  customerAddressSchema,
  customerContactSchema,
  decideCreditRequestSchema,
  importCustomersBatchSchema,
  updateCustomerSchema,
  updateFollowUpStatusSchema,
  updateLeadStageSchema,
} from "@/validations/crm";

export async function generateNextCustomerCode(
  tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0],
  organizationId: string
): Promise<string> {
  const locked = await tx.execute<{
    id: string;
    customer_code_prefix: string;
    next_customer_seq: number;
  }>(sql`
    SELECT id, customer_code_prefix, next_customer_seq
    FROM manufacturing.factory_profiles
    WHERE organization_id = ${organizationId}
    FOR UPDATE
  `);
  const row = locked.rows[0];
  if (!row) {
    throw new NotFoundError("Factory profile not found for customer code generation.");
  }
  const code = `${row.customer_code_prefix}-${String(row.next_customer_seq).padStart(5, "0")}`;
  await tx
    .update(factoryProfiles)
    .set({ nextCustomerSeq: row.next_customer_seq + 1, updatedAt: new Date() })
    .where(eq(factoryProfiles.id, row.id));
  return code;
}

export async function generateNextLeadCode(
  tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0],
  organizationId: string
): Promise<string> {
  const locked = await tx.execute<{
    id: string;
    next_lead_seq: number;
  }>(sql`
    SELECT id, next_lead_seq
    FROM manufacturing.factory_profiles
    WHERE organization_id = ${organizationId}
    FOR UPDATE
  `);
  const row = locked.rows[0];
  if (!row) {
    throw new NotFoundError("Factory profile not found for lead code generation.");
  }
  const code = `LEAD-${String(row.next_lead_seq).padStart(5, "0")}`;
  await tx
    .update(factoryProfiles)
    .set({ nextLeadSeq: row.next_lead_seq + 1, updatedAt: new Date() })
    .where(eq(factoryProfiles.id, row.id));
  return code;
}

export async function getCrmDashboardSummary(ctx: FactoryContext) {
  const db = getDb();
  const orgId = ctx.organizationId;

  const [customerCounts, leadCounts, followUpRows, enquiryCounts, distributorCounts] =
    await Promise.all([
      db
        .select({
          total: sql<number>`count(*)::int`,
          active: sql<number>`count(*) filter (where ${customers.status} = 'active')::int`,
          retail: sql<number>`count(*) filter (where ${customers.segment} = 'b2c')::int`,
          wholesale: sql<number>`count(*) filter (where ${customers.customerType} = 'wholesale_buyer')::int`,
          distributors: sql<number>`count(*) filter (where ${customers.customerType} = 'distributor')::int`,
        })
        .from(customers)
        .where(eq(customers.organizationId, orgId)),
      db
        .select({
          open: sql<number>`count(*) filter (where ${crmLeads.stage} not in ('converted', 'lost'))::int`,
          qualified: sql<number>`count(*) filter (where ${crmLeads.stage} = 'qualified')::int`,
          converted: sql<number>`count(*) filter (where ${crmLeads.stage} = 'converted')::int`,
        })
        .from(crmLeads)
        .where(eq(crmLeads.organizationId, orgId)),
      db
        .select({
          status: crmFollowUps.status,
          scheduledAt: crmFollowUps.scheduledAt,
        })
        .from(crmFollowUps)
        .where(
          and(
            eq(crmFollowUps.organizationId, orgId),
            sql`${crmFollowUps.status} IN ('pending', 'in_progress')`
          )
        )
        .limit(500),
      db
        .select({
          newEnquiries: sql<number>`count(*) filter (where ${publicEnquiries.status} = 'new')::int`,
        })
        .from(publicEnquiries),
      db
        .select({
          pendingDistributors: sql<number>`count(*) filter (where ${distributorApplications.status} = 'pending_review')::int`,
        })
        .from(distributorApplications),
    ]);

  const now = new Date();
  let overdueFollowUps = 0;
  for (const f of followUpRows) {
    if (isFollowUpOverdue(f.status, f.scheduledAt, now)) {
      overdueFollowUps++;
    }
  }

  return {
    totalCustomers: customerCounts[0]?.total ?? 0,
    activeCustomers: customerCounts[0]?.active ?? 0,
    retailCustomers: customerCounts[0]?.retail ?? 0,
    wholesaleCustomers: customerCounts[0]?.wholesale ?? 0,
    approvedDistributors: customerCounts[0]?.distributors ?? 0,
    openLeads: leadCounts[0]?.open ?? 0,
    qualifiedLeads: leadCounts[0]?.qualified ?? 0,
    convertedLeads: leadCounts[0]?.converted ?? 0,
    pendingFollowUps: followUpRows.length,
    overdueFollowUps,
    newEnquiries: enquiryCounts[0]?.newEnquiries ?? 0,
    pendingDistributors: distributorCounts[0]?.pendingDistributors ?? 0,
  };
}

export async function listCustomers(
  ctx: FactoryContext,
  params?: {
    search?: string;
    customerType?: CustomerType;
    status?: CustomerStatus;
    page?: number;
    pageSize?: number;
  }
) {
  const db = getDb();
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params?.pageSize ?? 20));
  const offset = (page - 1) * pageSize;
  const includeCredit = ctx.permissions.has(PERMISSION_CODES.FACTORY_CRM_CREDIT_READ);

  const conditions = [eq(customers.organizationId, ctx.organizationId)];
  if (params?.customerType) conditions.push(eq(customers.customerType, params.customerType));
  if (params?.status) conditions.push(eq(customers.status, params.status));
  if (params?.search?.trim()) {
    const pattern = `%${params.search.trim()}%`;
    const cond = or(
      ilike(customers.name, pattern),
      ilike(customers.businessName, pattern),
      ilike(customers.customerCode, pattern),
      ilike(customers.mobile, pattern)
    );
    if (cond) conditions.push(cond);
  }

  const rows = await db
    .select({
      id: customers.id,
      customerCode: customers.customerCode,
      name: customers.name,
      businessName: customers.businessName,
      customerType: customers.customerType,
      segment: customers.segment,
      status: customers.status,
      primaryContactName: customers.primaryContactName,
      mobile: customers.mobile,
      email: customers.email,
      gstStatus: customers.gstStatus,
      gstVerificationStatus: customers.gstVerificationStatus,
      paymentTerms: customers.paymentTerms,
      approvedCreditLimit: customers.approvedCreditLimit,
      creditStatus: customers.creditStatus,
      assignedEmployeeId: customers.assignedEmployeeId,
      createdAt: customers.createdAt,
    })
    .from(customers)
    .where(and(...conditions))
    .orderBy(desc(customers.createdAt))
    .limit(pageSize + 1)
    .offset(offset);

  const hasNextPage = rows.length > pageSize;
  const items = rows.slice(0, pageSize).map((row) => ({
    ...row,
    approvedCreditLimit: includeCredit ? row.approvedCreditLimit : null,
  }));

  return { items, hasNextPage };
}

export async function searchCustomersForSelector(ctx: FactoryContext, query: string) {
  const db = getDb();
  const trimmed = query.trim();
  const conditions = [
    eq(customers.organizationId, ctx.organizationId),
    eq(customers.status, "active"),
  ];
  if (trimmed) {
    const pattern = `%${trimmed}%`;
    const cond = or(
      ilike(customers.name, pattern),
      ilike(customers.businessName, pattern),
      ilike(customers.customerCode, pattern),
      ilike(customers.mobile, pattern)
    );
    if (cond) conditions.push(cond);
  }

  return db
    .select({
      id: customers.id,
      customerCode: customers.customerCode,
      name: customers.name,
      businessName: customers.businessName,
      customerType: customers.customerType,
      pricingCategory: customers.pricingCategory,
      paymentTerms: customers.paymentTerms,
    })
    .from(customers)
    .where(and(...conditions))
    .orderBy(asc(customers.name))
    .limit(15);
}

export async function findPotentialCustomerDuplicates(
  ctx: FactoryContext,
  params: { mobile?: string; email?: string; gstin?: string }
) {
  const db = getDb();
  const checks = [];
  if (params.mobile?.trim()) checks.push(eq(customers.mobile, params.mobile.trim()));
  if (params.email?.trim()) checks.push(ilike(customers.email, params.email.trim()));
  if (params.gstin?.trim()) checks.push(eq(customers.gstin, params.gstin.trim().toUpperCase()));
  if (checks.length === 0) return [];

  return db
    .select({
      id: customers.id,
      customerCode: customers.customerCode,
      name: customers.name,
      businessName: customers.businessName,
      mobile: customers.mobile,
      email: customers.email,
      gstin: customers.gstin,
    })
    .from(customers)
    .where(and(eq(customers.organizationId, ctx.organizationId), or(...checks)))
    .limit(10);
}

export async function getCustomerDetail(ctx: FactoryContext, customerId: string) {
  const db = getDb();
  const includeCredit = ctx.permissions.has(PERMISSION_CODES.FACTORY_CRM_CREDIT_READ);
  const includePricing = ctx.permissions.has(PERMISSION_CODES.FACTORY_CRM_PRICING_READ);

  const [customer] = await db
    .select()
    .from(customers)
    .where(and(eq(customers.id, customerId), eq(customers.organizationId, ctx.organizationId)))
    .limit(1);

  if (!customer) return null;

  const [contacts, addresses, leads, followUps, communications, pricingAgreements, creditRequests] =
    await Promise.all([
      db
        .select()
        .from(customerContacts)
        .where(eq(customerContacts.customerId, customerId))
        .orderBy(desc(customerContacts.isPrimary), asc(customerContacts.name))
        .limit(25),
      db
        .select()
        .from(customerAddresses)
        .where(eq(customerAddresses.customerId, customerId))
        .orderBy(desc(customerAddresses.isDefaultBilling), asc(customerAddresses.city))
        .limit(25),
      db
        .select()
        .from(crmLeads)
        .where(eq(crmLeads.convertedCustomerId, customerId))
        .orderBy(desc(crmLeads.createdAt))
        .limit(20),
      db
        .select()
        .from(crmFollowUps)
        .where(eq(crmFollowUps.customerId, customerId))
        .orderBy(desc(crmFollowUps.scheduledAt))
        .limit(25),
      db
        .select()
        .from(crmCommunications)
        .where(eq(crmCommunications.customerId, customerId))
        .orderBy(desc(crmCommunications.createdAt))
        .limit(25),
      includePricing
        ? db
            .select()
            .from(customerPricingAgreements)
            .where(eq(customerPricingAgreements.customerId, customerId))
            .orderBy(desc(customerPricingAgreements.createdAt))
            .limit(25)
        : Promise.resolve([]),
      includeCredit
        ? db
            .select()
            .from(customerCreditRequests)
            .where(eq(customerCreditRequests.customerId, customerId))
            .orderBy(desc(customerCreditRequests.createdAt))
            .limit(20)
        : Promise.resolve([]),
    ]);

  return {
    customer: {
      ...customer,
      approvedCreditLimit: includeCredit ? customer.approvedCreditLimit : null,
    },
    contacts,
    addresses,
    leads,
    followUps,
    communications,
    pricingAgreements,
    creditRequests,
  };
}

export async function createCustomer(ctx: FactoryContext, rawInput: unknown) {
  const parsed = createCustomerSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid customer payload.");
  }
  const input = parsed.data;

  let gstVerificationStatus: "unverified" | "format_valid" = "unverified";
  let normalizedGstin: string | null = null;
  if (input.gstin?.trim()) {
    const gstCheck = validateGstinFormat(input.gstin);
    if (!gstCheck.validFormat || !gstCheck.checksumValid) {
      throw new ValidationError("GSTIN format or checksum is invalid.");
    }
    normalizedGstin = gstCheck.normalized;
    gstVerificationStatus = "format_valid";
  }

  const db = getDb();
  const created = await db.transaction(async (tx) => {
    const customerCode =
      input.customerCode?.trim() || (await generateNextCustomerCode(tx, ctx.organizationId));

    const [cust] = await tx
      .insert(customers)
      .values({
        organizationId: ctx.organizationId,
        customerCode,
        name: input.name,
        businessName: input.businessName || null,
        legalBusinessName: input.legalBusinessName || null,
        customerType: input.customerType,
        segment: input.segment,
        status: input.status,
        source: input.source,
        primaryContactName: input.primaryContactName || input.name,
        mobile: input.mobile || null,
        alternateMobile: input.alternateMobile || null,
        email: input.email || null,
        whatsapp: input.whatsapp || null,
        preferredContactMethod: input.preferredContactMethod,
        gstStatus: input.gstStatus,
        gstin: normalizedGstin,
        gstVerificationStatus,
        website: input.website || null,
        paymentTerms: input.paymentTerms,
        customPaymentDays: input.customPaymentDays ?? null,
        pricingCategory: input.pricingCategory,
        assignedEmployeeId: input.assignedEmployeeId || null,
        tags: input.tags,
        notes: input.notes || null,
        createdByUserId: ctx.user.userId,
      })
      .returning();

    if (!cust) {
      throw new ValidationError("Unable to create customer record.");
    }

    if (input.addressLine1 && input.city && input.state && input.pinCode) {
      await tx.insert(customerAddresses).values({
        organizationId: ctx.organizationId,
        customerId: cust.id,
        addressType: "billing",
        label: "Primary Billing",
        contactPerson: input.primaryContactName || input.name,
        line1: input.addressLine1,
        city: input.city,
        district: input.district || null,
        state: input.state,
        pinCode: input.pinCode,
        country: "India",
        isDefaultBilling: true,
        isDefaultShipping: true,
      });
    }

    return cust;
  });

  await recordSecurityEvent({
    eventType: "factory.customer.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: created.id,
    outcome: "success",
  });
  revalidatePath("/factory/customers");
  revalidatePath("/factory/crm");
  return created;
}

export async function updateCustomer(ctx: FactoryContext, rawInput: unknown) {
  const parsed = updateCustomerSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid customer update.");
  }
  const input = parsed.data;
  const db = getDb();

  let gstUpdate: { gstin?: string | null; gstVerificationStatus?: "unverified" | "format_valid" } =
    {};
  if (input.gstin !== undefined) {
    if (!input.gstin.trim()) {
      gstUpdate = { gstin: null, gstVerificationStatus: "unverified" };
    } else {
      const gstCheck = validateGstinFormat(input.gstin);
      if (!gstCheck.validFormat || !gstCheck.checksumValid) {
        throw new ValidationError("GSTIN format or checksum is invalid.");
      }
      gstUpdate = { gstin: gstCheck.normalized, gstVerificationStatus: "format_valid" };
    }
  }

  const [updated] = await db
    .update(customers)
    .set({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.businessName !== undefined ? { businessName: input.businessName || null } : {}),
      ...(input.customerType !== undefined ? { customerType: input.customerType } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.mobile !== undefined ? { mobile: input.mobile || null } : {}),
      ...(input.email !== undefined ? { email: input.email || null } : {}),
      ...(input.paymentTerms !== undefined ? { paymentTerms: input.paymentTerms } : {}),
      ...(input.assignedEmployeeId !== undefined
        ? { assignedEmployeeId: input.assignedEmployeeId || null }
        : {}),
      ...(input.notes !== undefined ? { notes: input.notes || null } : {}),
      ...gstUpdate,
      updatedAt: new Date(),
    })
    .where(and(eq(customers.id, input.id), eq(customers.organizationId, ctx.organizationId)))
    .returning();

  if (!updated) {
    throw new NotFoundError("Customer not found.");
  }

  await recordSecurityEvent({
    eventType: "factory.customer.updated",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: updated.id,
    outcome: "success",
  });
  revalidatePath("/factory/customers");
  revalidatePath(`/factory/customers/${updated.id}`);
  return updated;
}

export async function addCustomerContact(ctx: FactoryContext, rawInput: unknown) {
  const parsed = customerContactSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid contact input.");
  }
  const input = parsed.data;
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const [cust] = await tx
      .select({ id: customers.id })
      .from(customers)
      .where(
        and(eq(customers.id, input.customerId), eq(customers.organizationId, ctx.organizationId))
      )
      .limit(1);
    if (!cust) throw new NotFoundError("Customer not found.");

    if (input.isPrimary) {
      await tx
        .update(customerContacts)
        .set({ isPrimary: false, updatedAt: new Date() })
        .where(eq(customerContacts.customerId, input.customerId));
    }

    const [row] = await tx
      .insert(customerContacts)
      .values({
        organizationId: ctx.organizationId,
        customerId: input.customerId,
        name: input.name,
        designation: input.designation || null,
        department: input.department || null,
        roleLabel: input.roleLabel || null,
        mobile: input.mobile || null,
        email: input.email || null,
        preferredContactMethod: input.preferredContactMethod,
        isPrimary: input.isPrimary,
      })
      .returning();
    return row;
  });

  revalidatePath(`/factory/customers/${input.customerId}`);
  return created;
}

export async function addCustomerAddress(ctx: FactoryContext, rawInput: unknown) {
  const parsed = customerAddressSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid address input.");
  }
  const input = parsed.data;
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const [cust] = await tx
      .select({ id: customers.id })
      .from(customers)
      .where(
        and(eq(customers.id, input.customerId), eq(customers.organizationId, ctx.organizationId))
      )
      .limit(1);
    if (!cust) throw new NotFoundError("Customer not found.");

    if (input.isDefaultBilling) {
      await tx
        .update(customerAddresses)
        .set({ isDefaultBilling: false, updatedAt: new Date() })
        .where(eq(customerAddresses.customerId, input.customerId));
    }
    if (input.isDefaultShipping) {
      await tx
        .update(customerAddresses)
        .set({ isDefaultShipping: false, updatedAt: new Date() })
        .where(eq(customerAddresses.customerId, input.customerId));
    }

    const [row] = await tx
      .insert(customerAddresses)
      .values({
        organizationId: ctx.organizationId,
        customerId: input.customerId,
        addressType: input.addressType,
        label: input.label || null,
        contactPerson: input.contactPerson || null,
        line1: input.line1,
        line2: input.line2 || null,
        city: input.city,
        district: input.district || null,
        state: input.state,
        pinCode: input.pinCode,
        country: input.country,
        isDefaultBilling: input.isDefaultBilling,
        isDefaultShipping: input.isDefaultShipping,
      })
      .returning();
    return row;
  });

  revalidatePath(`/factory/customers/${input.customerId}`);
  return created;
}

export async function listLeads(
  ctx: FactoryContext,
  params?: { stage?: LeadStage; search?: string; page?: number; pageSize?: number }
) {
  const db = getDb();
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params?.pageSize ?? 40));
  const offset = (page - 1) * pageSize;

  const conditions = [eq(crmLeads.organizationId, ctx.organizationId)];
  if (params?.stage) conditions.push(eq(crmLeads.stage, params.stage));
  if (params?.search?.trim()) {
    const pattern = `%${params.search.trim()}%`;
    const cond = or(
      ilike(crmLeads.contactName, pattern),
      ilike(crmLeads.businessName, pattern),
      ilike(crmLeads.leadCode, pattern)
    );
    if (cond) conditions.push(cond);
  }

  const rows = await db
    .select()
    .from(crmLeads)
    .where(and(...conditions))
    .orderBy(desc(crmLeads.updatedAt))
    .limit(pageSize + 1)
    .offset(offset);

  return {
    items: rows.slice(0, pageSize),
    hasNextPage: rows.length > pageSize,
  };
}

export async function getLeadDetail(ctx: FactoryContext, leadId: string) {
  const db = getDb();
  const [lead] = await db
    .select()
    .from(crmLeads)
    .where(and(eq(crmLeads.id, leadId), eq(crmLeads.organizationId, ctx.organizationId)))
    .limit(1);
  if (!lead) return null;

  const [history, followUps, communications] = await Promise.all([
    db
      .select()
      .from(crmLeadStageHistory)
      .where(eq(crmLeadStageHistory.leadId, leadId))
      .orderBy(desc(crmLeadStageHistory.createdAt))
      .limit(30),
    db
      .select()
      .from(crmFollowUps)
      .where(eq(crmFollowUps.leadId, leadId))
      .orderBy(desc(crmFollowUps.scheduledAt))
      .limit(25),
    db
      .select()
      .from(crmCommunications)
      .where(eq(crmCommunications.leadId, leadId))
      .orderBy(desc(crmCommunications.createdAt))
      .limit(25),
  ]);

  return { lead, history, followUps, communications };
}

export async function createLead(ctx: FactoryContext, rawInput: unknown) {
  const parsed = createLeadSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid lead payload.");
  }
  const input = parsed.data;
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const leadCode = await generateNextLeadCode(tx, ctx.organizationId);
    const [row] = await tx
      .insert(crmLeads)
      .values({
        organizationId: ctx.organizationId,
        leadCode,
        contactName: input.contactName,
        businessName: input.businessName || null,
        customerType: input.customerType,
        mobile: input.mobile || null,
        email: input.email || null,
        source: input.source,
        stage: "new",
        priority: input.priority,
        productId: input.productId || null,
        variantId: input.variantId || null,
        productInterestSummary: input.productInterestSummary || null,
        requestedQuantity: input.requestedQuantity || null,
        requestedUnitCode: input.requestedUnitCode || null,
        estimatedValueInr: input.estimatedValueInr || null,
        assignedEmployeeId: input.assignedEmployeeId || null,
        nextFollowUpAt: input.nextFollowUpAt ? new Date(input.nextFollowUpAt) : null,
        notes: input.notes || null,
        createdByUserId: ctx.user.userId,
      })
      .returning();

    if (!row) throw new ValidationError("Unable to create lead.");

    await tx.insert(crmLeadStageHistory).values({
      organizationId: ctx.organizationId,
      leadId: row.id,
      fromStage: null,
      toStage: "new",
      changedByUserId: ctx.user.userId,
    });

    return row;
  });

  await recordSecurityEvent({
    eventType: "factory.crm.lead.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: created.id,
    outcome: "success",
  });
  revalidatePath("/factory/crm");
  revalidatePath("/factory/crm/leads");
  revalidatePath("/factory/crm/pipeline");
  return created;
}

export async function updateLeadStage(ctx: FactoryContext, rawInput: unknown) {
  const parsed = updateLeadStageSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid stage transition.");
  }
  const input = parsed.data;
  const db = getDb();

  const updated = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(crmLeads)
      .where(and(eq(crmLeads.id, input.leadId), eq(crmLeads.organizationId, ctx.organizationId)))
      .limit(1);
    if (!existing) throw new NotFoundError("Lead not found.");

    const check = isValidLeadStageTransition(existing.stage, input.toStage, input.reason);
    if (!check.allowed) {
      throw new ValidationError(check.error || "Invalid stage transition.");
    }

    const [row] = await tx
      .update(crmLeads)
      .set({
        stage: input.toStage,
        lostReason: input.toStage === "lost" ? input.reason || null : existing.lostReason,
        version: existing.version + 1,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(crmLeads.id, input.leadId),
          eq(crmLeads.organizationId, ctx.organizationId),
          eq(crmLeads.version, input.expectedVersion)
        )
      )
      .returning();

    if (!row) {
      throw new ConflictError("Lead was modified by another user. Refresh and try again.");
    }

    await tx.insert(crmLeadStageHistory).values({
      organizationId: ctx.organizationId,
      leadId: row.id,
      fromStage: existing.stage,
      toStage: input.toStage,
      reason: input.reason || null,
      changedByUserId: ctx.user.userId,
    });

    return row;
  });

  revalidatePath("/factory/crm/leads");
  revalidatePath("/factory/crm/pipeline");
  revalidatePath(`/factory/crm/leads/${updated.id}`);
  return updated;
}

export async function convertEnquiryToLead(ctx: FactoryContext, rawInput: unknown) {
  const parsed = convertEnquiryToLeadSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid enquiry conversion.");
  }
  const input = parsed.data;
  const db = getDb();

  const lead = await db.transaction(async (tx) => {
    const [existingLead] = await tx
      .select()
      .from(crmLeads)
      .where(eq(crmLeads.sourceEnquiryId, input.enquiryId))
      .limit(1);
    if (existingLead) {
      throw new ConflictError(`Enquiry already converted to lead ${existingLead.leadCode}.`);
    }

    const [enq] = await tx
      .select()
      .from(publicEnquiries)
      .where(eq(publicEnquiries.id, input.enquiryId))
      .limit(1);
    if (!enq) throw new NotFoundError("Website enquiry not found.");

    const leadCode = await generateNextLeadCode(tx, ctx.organizationId);
    const [created] = await tx
      .insert(crmLeads)
      .values({
        organizationId: ctx.organizationId,
        leadCode,
        contactName: enq.contactName,
        businessName: enq.businessName || null,
        customerType:
          enq.enquiryType === "wholesale_enquiry" ? "wholesale_buyer" : "other_business",
        mobile: enq.phone || null,
        email: enq.email,
        source: "website",
        stage: "new",
        priority: input.priority,
        productInterestSummary: enq.interestedCategory || enq.subject || null,
        requestedQuantity: enq.estimatedQuantity || null,
        requestedUnitCode: enq.quantityUnit || null,
        sourceEnquiryId: enq.id,
        assignedEmployeeId: input.assignedEmployeeId || null,
        notes: input.notes || enq.message,
        createdByUserId: ctx.user.userId,
      })
      .returning();

    if (!created) throw new ValidationError("Unable to create lead from enquiry.");

    await tx.insert(crmLeadStageHistory).values({
      organizationId: ctx.organizationId,
      leadId: created.id,
      fromStage: null,
      toStage: "new",
      reason: `Converted from enquiry ${enq.referenceNumber}`,
      changedByUserId: ctx.user.userId,
    });

    await tx
      .update(publicEnquiries)
      .set({ status: "in_review", updatedAt: new Date() })
      .where(eq(publicEnquiries.id, enq.id));

    return created;
  });

  await recordSecurityEvent({
    eventType: "factory.crm.enquiry.converted_to_lead",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: lead.id,
    outcome: "success",
  });
  revalidatePath("/factory/crm/enquiries");
  revalidatePath("/factory/crm/leads");
  revalidatePath("/factory/crm/pipeline");
  return lead;
}

export async function convertLeadToCustomer(ctx: FactoryContext, rawInput: unknown) {
  const parsed = convertLeadToCustomerSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid conversion input.");
  }
  const input = parsed.data;
  const db = getDb();

  const result = await db.transaction(async (tx) => {
    const [lead] = await tx
      .select()
      .from(crmLeads)
      .where(and(eq(crmLeads.id, input.leadId), eq(crmLeads.organizationId, ctx.organizationId)))
      .limit(1);
    if (!lead) throw new NotFoundError("Lead not found.");
    if (lead.stage === "converted" || lead.convertedCustomerId) {
      throw new ConflictError("Lead has already been converted to a customer.");
    }
    if (lead.stage === "lost") {
      throw new ValidationError("Lost leads cannot be converted to customers.");
    }

    let customerId = input.existingCustomerId || null;
    if (customerId) {
      const [existingCust] = await tx
        .select({ id: customers.id })
        .from(customers)
        .where(and(eq(customers.id, customerId), eq(customers.organizationId, ctx.organizationId)))
        .limit(1);
      if (!existingCust) throw new NotFoundError("Selected existing customer not found.");
    } else {
      const customerCode = await generateNextCustomerCode(tx, ctx.organizationId);
      const custType = input.customerType ?? lead.customerType;
      const [newCust] = await tx
        .insert(customers)
        .values({
          organizationId: ctx.organizationId,
          customerCode,
          name: lead.businessName || lead.contactName,
          businessName: lead.businessName || null,
          customerType: custType,
          segment: custType === "individual_retail" ? "b2c" : "b2b",
          status: "active",
          source: lead.source,
          primaryContactName: lead.contactName,
          mobile: lead.mobile || null,
          email: lead.email || null,
          assignedEmployeeId: lead.assignedEmployeeId,
          sourceLeadId: lead.id,
          createdByUserId: ctx.user.userId,
        })
        .returning({ id: customers.id });
      if (!newCust) throw new ValidationError("Unable to create customer.");
      customerId = newCust.id;
    }

    const now = new Date();
    await tx
      .update(crmLeads)
      .set({
        stage: "converted",
        convertedCustomerId: customerId,
        convertedAt: now,
        version: lead.version + 1,
        updatedAt: now,
      })
      .where(eq(crmLeads.id, lead.id));

    await tx.insert(crmLeadStageHistory).values({
      organizationId: ctx.organizationId,
      leadId: lead.id,
      fromStage: lead.stage,
      toStage: "converted",
      reason: "Converted to customer",
      changedByUserId: ctx.user.userId,
    });

    return { leadId: lead.id, customerId };
  });

  await recordSecurityEvent({
    eventType: "factory.crm.lead.converted_to_customer",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: result.customerId,
    outcome: "success",
  });
  revalidatePath("/factory/crm");
  revalidatePath("/factory/crm/leads");
  revalidatePath("/factory/customers");
  return result;
}

export async function listFollowUps(ctx: FactoryContext) {
  const db = getDb();
  const rows = await db
    .select()
    .from(crmFollowUps)
    .where(eq(crmFollowUps.organizationId, ctx.organizationId))
    .orderBy(asc(crmFollowUps.scheduledAt))
    .limit(100);

  const now = new Date();
  return rows.map((row) => ({
    ...row,
    isOverdue: isFollowUpOverdue(row.status, row.scheduledAt, now),
  }));
}

export async function createFollowUp(ctx: FactoryContext, rawInput: unknown) {
  const parsed = createFollowUpSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid follow-up payload.");
  }
  const input = parsed.data;
  if (!input.customerId && !input.leadId) {
    throw new ValidationError("Follow-up must reference a customer or lead.");
  }

  const db = getDb();
  const [created] = await db
    .insert(crmFollowUps)
    .values({
      organizationId: ctx.organizationId,
      customerId: input.customerId || null,
      leadId: input.leadId || null,
      title: input.title,
      followUpType: input.followUpType,
      assignedEmployeeId: input.assignedEmployeeId || null,
      scheduledAt: new Date(input.scheduledAt),
      priority: input.priority,
      description: input.description || null,
      status: "pending",
      createdByUserId: ctx.user.userId,
    })
    .returning();

  revalidatePath("/factory/crm/follow-ups");
  revalidatePath("/factory/crm");
  return created;
}

export async function updateFollowUpStatus(ctx: FactoryContext, rawInput: unknown) {
  const parsed = updateFollowUpStatusSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid follow-up update.");
  }
  const input = parsed.data;
  const db = getDb();

  const [updated] = await db
    .update(crmFollowUps)
    .set({
      status: input.status,
      completedAt: input.status === "completed" ? new Date() : null,
      completionNotes: input.completionNotes || null,
      scheduledAt:
        input.status === "rescheduled" && input.rescheduledAt
          ? new Date(input.rescheduledAt)
          : undefined,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(crmFollowUps.id, input.followUpId),
        eq(crmFollowUps.organizationId, ctx.organizationId)
      )
    )
    .returning();

  if (!updated) throw new NotFoundError("Follow-up not found.");
  revalidatePath("/factory/crm/follow-ups");
  revalidatePath("/factory/crm");
  return updated;
}

export async function addCommunication(ctx: FactoryContext, rawInput: unknown) {
  const parsed = createCommunicationSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid communication entry.");
  }
  const input = parsed.data;
  if (!input.customerId && !input.leadId) {
    throw new ValidationError("Communication must reference a customer or lead.");
  }

  const db = getDb();
  const [created] = await db
    .insert(crmCommunications)
    .values({
      organizationId: ctx.organizationId,
      customerId: input.customerId || null,
      leadId: input.leadId || null,
      channel: input.channel,
      direction: input.direction,
      summary: input.summary,
      isProviderConfirmed: false,
      actorUserId: ctx.user.userId,
    })
    .returning();

  if (input.customerId) revalidatePath(`/factory/customers/${input.customerId}`);
  if (input.leadId) revalidatePath(`/factory/crm/leads/${input.leadId}`);
  return created;
}

export async function createCustomerPricingAgreement(ctx: FactoryContext, rawInput: unknown) {
  const parsed = createCustomerPricingSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid pricing agreement.");
  }
  const input = parsed.data;
  const db = getDb();

  const agreement = await db.transaction(async (tx) => {
    const [cust] = await tx
      .select({ id: customers.id })
      .from(customers)
      .where(
        and(eq(customers.id, input.customerId), eq(customers.organizationId, ctx.organizationId))
      )
      .limit(1);
    if (!cust) throw new NotFoundError("Customer not found.");

    const [prod] = await tx
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, input.productId), eq(products.organizationId, ctx.organizationId)))
      .limit(1);
    if (!prod) throw new NotFoundError("Product not found.");

    const [created] = await tx
      .insert(customerPricingAgreements)
      .values({
        organizationId: ctx.organizationId,
        customerId: input.customerId,
        productId: input.productId,
        variantId: input.variantId || null,
        pricingMode: input.pricingMode,
        unitPriceInr: input.unitPriceInr || null,
        discountValue: input.discountValue || null,
        unitCode: input.unitCode,
        minQuantity: input.minQuantity,
        effectiveFrom: new Date(input.effectiveFrom),
        effectiveTo: input.effectiveTo ? new Date(input.effectiveTo) : null,
        isActive: true,
        approvedByUserId: ctx.user.userId,
        notes: input.notes || null,
      })
      .returning();

    if (!created) throw new ValidationError("Unable to create pricing agreement.");

    await tx.insert(customerPricingHistory).values({
      organizationId: ctx.organizationId,
      agreementId: created.id,
      customerId: input.customerId,
      productId: input.productId,
      previousSummary: null,
      newSummary: `${input.pricingMode}: ${input.unitPriceInr || input.discountValue || "0"} (${input.unitCode}, min ${input.minQuantity})`,
      reason: input.reason || null,
      changedByUserId: ctx.user.userId,
    });

    return created;
  });

  await recordSecurityEvent({
    eventType: "factory.crm.pricing.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: agreement.id,
    outcome: "success",
  });
  revalidatePath("/factory/crm/pricing");
  revalidatePath(`/factory/customers/${input.customerId}`);
  return agreement;
}

export async function requestCustomerCredit(ctx: FactoryContext, rawInput: unknown) {
  const parsed = creditRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid credit request.");
  }
  const input = parsed.data;
  const db = getDb();

  const req = await db.transaction(async (tx) => {
    const [cust] = await tx
      .select({ id: customers.id, approvedCreditLimit: customers.approvedCreditLimit })
      .from(customers)
      .where(
        and(eq(customers.id, input.customerId), eq(customers.organizationId, ctx.organizationId))
      )
      .limit(1);
    if (!cust) throw new NotFoundError("Customer not found.");

    const [created] = await tx
      .insert(customerCreditRequests)
      .values({
        organizationId: ctx.organizationId,
        customerId: input.customerId,
        requestedLimitInr: input.requestedLimitInr,
        previousLimitInr: cust.approvedCreditLimit,
        paymentTerms: input.paymentTerms,
        reason: input.reason,
        status: "pending",
        requestedByUserId: ctx.user.userId,
      })
      .returning();

    await tx
      .update(customers)
      .set({ creditStatus: "pending_approval", updatedAt: new Date() })
      .where(eq(customers.id, cust.id));

    return created;
  });

  revalidatePath("/factory/crm/credit");
  revalidatePath(`/factory/customers/${input.customerId}`);
  return req;
}

export async function decideCreditRequest(ctx: FactoryContext, rawInput: unknown) {
  const parsed = decideCreditRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid credit decision.");
  }
  const input = parsed.data;
  const db = getDb();

  const result = await db.transaction(async (tx) => {
    const [req] = await tx
      .select()
      .from(customerCreditRequests)
      .where(
        and(
          eq(customerCreditRequests.id, input.requestId),
          eq(customerCreditRequests.organizationId, ctx.organizationId)
        )
      )
      .limit(1);
    if (!req) throw new NotFoundError("Credit request not found.");
    if (req.status !== "pending") {
      throw new ConflictError("Credit request has already been decided.");
    }
    if (req.requestedByUserId === ctx.user.userId) {
      throw new ValidationError(
        "Independent approval required: requester cannot approve own credit request."
      );
    }

    const now = new Date();
    const [updatedReq] = await tx
      .update(customerCreditRequests)
      .set({
        status: input.decision,
        reviewedByUserId: ctx.user.userId,
        reviewedAt: now,
        reviewNote: input.reviewNote || null,
      })
      .where(
        and(eq(customerCreditRequests.id, req.id), eq(customerCreditRequests.status, "pending"))
      )
      .returning();
    if (!updatedReq) throw new ConflictError("Concurrent credit approval detected.");

    if (input.decision === "approved") {
      await tx
        .update(customers)
        .set({
          creditEligible: true,
          approvedCreditLimit: req.requestedLimitInr,
          paymentTerms: req.paymentTerms,
          creditStatus: "approved",
          updatedAt: now,
        })
        .where(eq(customers.id, req.customerId));
    } else {
      await tx
        .update(customers)
        .set({ creditStatus: "not_enabled", updatedAt: now })
        .where(eq(customers.id, req.customerId));
    }

    return updatedReq;
  });

  await recordSecurityEvent({
    eventType: `factory.crm.credit.${input.decision}`,
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: result.id,
    outcome: "success",
  });
  revalidatePath("/factory/crm/credit");
  revalidatePath(`/factory/customers/${result.customerId}`);
  return result;
}

export async function importCustomersBatch(ctx: FactoryContext, rawInput: unknown) {
  const parsed = importCustomersBatchSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid import batch.");
  }

  const db = getDb();
  const createdIds: string[] = [];

  await db.transaction(async (tx) => {
    for (const row of parsed.data.rows) {
      const code = await generateNextCustomerCode(tx, ctx.organizationId);
      let gstin: string | null = null;
      let gstVerificationStatus: "unverified" | "format_valid" = "unverified";
      if (row.gstin?.trim()) {
        const g = validateGstinFormat(row.gstin);
        if (g.validFormat && g.checksumValid) {
          gstin = g.normalized;
          gstVerificationStatus = "format_valid";
        }
      }
      const [cust] = await tx
        .insert(customers)
        .values({
          organizationId: ctx.organizationId,
          customerCode: code,
          name: row.name,
          businessName: row.businessName || null,
          customerType: row.customerType,
          segment: row.customerType === "individual_retail" ? "b2c" : "b2b",
          status: "active",
          source: "manual",
          mobile: row.mobile || null,
          email: row.email || null,
          gstin,
          gstVerificationStatus,
          createdByUserId: ctx.user.userId,
        })
        .returning({ id: customers.id });
      if (cust) createdIds.push(cust.id);
    }
  });

  await recordSecurityEvent({
    eventType: "factory.customers.imported",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { count: createdIds.length },
  });
  revalidatePath("/factory/customers");
  return { importedCount: createdIds.length };
}

export async function exportCustomersCsv(ctx: FactoryContext): Promise<string> {
  const db = getDb();
  const includeCredit = ctx.permissions.has(PERMISSION_CODES.FACTORY_CRM_CREDIT_READ);
  const rows = await db
    .select({
      customerCode: customers.customerCode,
      name: customers.name,
      businessName: customers.businessName,
      customerType: customers.customerType,
      status: customers.status,
      mobile: customers.mobile,
      email: customers.email,
      paymentTerms: customers.paymentTerms,
      approvedCreditLimit: customers.approvedCreditLimit,
    })
    .from(customers)
    .where(eq(customers.organizationId, ctx.organizationId))
    .orderBy(asc(customers.customerCode))
    .limit(1000);

  await recordSecurityEvent({
    eventType: "factory.customers.exported",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    outcome: "success",
    metadata: { rowCount: rows.length },
  });

  const headers = [
    "Customer Code",
    "Name",
    "Business Name",
    "Type",
    "Status",
    "Mobile",
    "Email",
    "Payment Terms",
    ...(includeCredit ? ["Approved Credit Limit (INR)"] : []),
  ];

  const lines = [
    headers.map(sanitizeCsvCell).join(","),
    ...rows.map((r) =>
      [
        r.customerCode,
        r.name,
        r.businessName ?? "",
        r.customerType,
        r.status,
        r.mobile ?? "",
        r.email ?? "",
        r.paymentTerms,
        ...(includeCredit ? [r.approvedCreditLimit] : []),
      ]
        .map((c) => sanitizeCsvCell(String(c)))
        .join(",")
    ),
  ];

  return lines.join("\n");
}

export async function listFactoryEmployeesForAssignment(ctx: FactoryContext) {
  const db = getDb();
  return db
    .select({
      id: factoryEmployees.id,
      employeeCode: factoryEmployees.employeeCode,
      designation: factoryEmployees.designation,
    })
    .from(factoryEmployees)
    .where(
      and(
        eq(factoryEmployees.organizationId, ctx.organizationId),
        eq(factoryEmployees.employmentStatus, "active")
      )
    )
    .orderBy(asc(factoryEmployees.employeeCode))
    .limit(100);
}
