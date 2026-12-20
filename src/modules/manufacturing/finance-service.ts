import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import {
  calculateCommissionAndRevenue,
  calculateGatewayNetSettlement,
  calculateGstBreakdown,
  calculatePnlSummary,
  calculateSettlementPayable,
  validateBalancedJournalLines,
  validateRefundLimit,
} from "@/modules/manufacturing/finance-math";
import { sanitizeCsvCell } from "@/modules/manufacturing/product-math";
import {
  buildSequenceCode,
  formatScaledDecimal,
  parseScaledDecimal,
} from "@/modules/manufacturing/purchase-math";
import { recordSecurityEvent } from "@/server/auth/audit";
import { getDb } from "@/server/db/client";
import {
  bankReconciliations,
  codCollections,
  codRemittances,
  commissionRecords,
  commissionRules,
  creditNotes,
  customerReceivables,
  debitNotes,
  expenseRecords,
  factoryProfiles,
  financialAccounts,
  financialAuditEvents,
  financialPeriods,
  gatewaySettlements,
  inventoryBalances,
  inventoryItems,
  invoiceLines,
  invoices,
  journalEntries,
  journalEntryLines,
  manufacturerSettlements,
  paymentTransactions,
  refundRequests,
  settlementLines,
  supplierPayables,
  taxConfigurations,
  type AccountCategory,
} from "@/server/db/schema";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import {
  closeReopenPeriodSchema,
  createCommissionRuleSchema,
  createCreditOrDebitNoteSchema,
  createExpenseSchema,
  createFinancialAccountSchema,
  createFinancialPeriodSchema,
  createInvoiceSchema,
  createJournalEntrySchema,
  createRefundRequestSchema,
  createSettlementSchema,
  createTaxConfigSchema,
  internalBankTransferSchema,
  recordCodRemittanceSchema,
  recordGatewaySettlementSchema,
  recordPayablePaymentSchema,
  recordPaymentTransactionSchema,
  recordReceivableReceiptSchema,
  reverseJournalEntrySchema,
  updateSettlementStatusSchema,
} from "@/validations/finance";

type DbTx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

type FinanceSeqKey =
  | "nextJournalSeq"
  | "nextInvoiceSeq"
  | "nextCreditNoteSeq"
  | "nextExpenseSeq"
  | "nextSettlementSeq"
  | "nextPaymentSeq"
  | "nextRefundSeq";

const SEQ_PREFIX: Record<FinanceSeqKey, string> = {
  nextJournalSeq: "JRN",
  nextInvoiceSeq: "INV",
  nextCreditNoteSeq: "CRN",
  nextExpenseSeq: "EXP",
  nextSettlementSeq: "STL",
  nextPaymentSeq: "PAY",
  nextRefundSeq: "RFD",
};

const DEFAULT_SYSTEM_ACCOUNTS: Array<{
  accountCode: string;
  name: string;
  category: AccountCategory;
  subType: string;
}> = [
  { accountCode: "1001", name: "Cash in Hand", category: "asset", subType: "cash" },
  { accountCode: "1010", name: "Primary Bank Account", category: "asset", subType: "bank" },
  {
    accountCode: "1020",
    name: "Payment Gateway Clearing (Razorpay)",
    category: "asset",
    subType: "clearing",
  },
  { accountCode: "1030", name: "COD Receivables", category: "asset", subType: "receivable" },
  { accountCode: "1100", name: "Customer Receivables", category: "asset", subType: "receivable" },
  { accountCode: "1200", name: "Inventory Asset", category: "asset", subType: "inventory" },
  { accountCode: "2000", name: "Supplier Payables", category: "liability", subType: "payable" },
  {
    accountCode: "2010",
    name: "Manufacturer Settlement Payable",
    category: "liability",
    subType: "settlement_payable",
  },
  {
    accountCode: "2100",
    name: "Output CGST Payable",
    category: "liability",
    subType: "tax_payable",
  },
  {
    accountCode: "2101",
    name: "Output SGST Payable",
    category: "liability",
    subType: "tax_payable",
  },
  {
    accountCode: "2102",
    name: "Output IGST Payable",
    category: "liability",
    subType: "tax_payable",
  },
  { accountCode: "3000", name: "Owner Capital / Equity", category: "equity", subType: "capital" },
  { accountCode: "4000", name: "Product Sales Revenue", category: "revenue", subType: "sales" },
  {
    accountCode: "4010",
    name: "Platform Commission Revenue",
    category: "revenue",
    subType: "commission",
  },
  { accountCode: "4020", name: "Shipping Revenue", category: "revenue", subType: "shipping" },
  { accountCode: "4900", name: "Sales Returns & Refunds", category: "revenue", subType: "contra" },
  { accountCode: "5000", name: "Cost of Goods Sold", category: "cogs", subType: "cogs" },
  {
    accountCode: "6000",
    name: "Operating Expenses",
    category: "operating_expense",
    subType: "general",
  },
  {
    accountCode: "6010",
    name: "Payment Gateway Fees",
    category: "operating_expense",
    subType: "gateway_fees",
  },
  {
    accountCode: "6020",
    name: "Shipping & Freight Expense",
    category: "operating_expense",
    subType: "shipping",
  },
];

async function reserveFinanceSequence(
  tx: DbTx,
  organizationId: string,
  seqKey: FinanceSeqKey
): Promise<string> {
  const [profile] = await tx
    .select({
      id: factoryProfiles.id,
      nextJournalSeq: factoryProfiles.nextJournalSeq,
      nextInvoiceSeq: factoryProfiles.nextInvoiceSeq,
      nextCreditNoteSeq: factoryProfiles.nextCreditNoteSeq,
      nextExpenseSeq: factoryProfiles.nextExpenseSeq,
      nextSettlementSeq: factoryProfiles.nextSettlementSeq,
      nextPaymentSeq: factoryProfiles.nextPaymentSeq,
      nextRefundSeq: factoryProfiles.nextRefundSeq,
    })
    .from(factoryProfiles)
    .where(eq(factoryProfiles.organizationId, organizationId))
    .for("update")
    .limit(1);

  if (!profile) {
    throw new NotFoundError("Factory profile not found for organization.");
  }

  const currentSeq = profile[seqKey];
  await tx
    .update(factoryProfiles)
    .set({ [seqKey]: currentSeq + 1, updatedAt: new Date() })
    .where(eq(factoryProfiles.id, profile.id));

  return buildSequenceCode(SEQ_PREFIX[seqKey], currentSeq);
}

async function ensureDefaultAccountsTx(tx: DbTx, organizationId: string) {
  const existing = await tx
    .select()
    .from(financialAccounts)
    .where(eq(financialAccounts.organizationId, organizationId));

  if (existing.length > 0) return existing;

  const inserted = await tx
    .insert(financialAccounts)
    .values(
      DEFAULT_SYSTEM_ACCOUNTS.map((acc) => ({
        organizationId,
        accountCode: acc.accountCode,
        name: acc.name,
        category: acc.category,
        subType: acc.subType,
        currentBalance: "0.00",
        isSystem: true,
        isActive: true,
      }))
    )
    .returning();

  return inserted;
}

async function logFinanceAuditTx(
  tx: DbTx,
  organizationId: string,
  eventType: string,
  entityId: string,
  actorUserId: string,
  metadata: Record<string, unknown>
) {
  await tx.insert(financialAuditEvents).values({
    organizationId,
    eventType,
    entityId,
    actorUserId,
    metadata,
  });
}

function isDebitNormalCategory(category: AccountCategory): boolean {
  return (
    category === "asset" ||
    category === "cogs" ||
    category === "operating_expense" ||
    category === "other_expense"
  );
}

async function postBalancedJournalTx(
  tx: DbTx,
  params: {
    organizationId: string;
    actorUserId: string;
    postingDate: string;
    sourceModule: string;
    sourceRecordId?: string;
    narration: string;
    idempotencyKey: string;
    lines: Array<{
      accountId: string;
      debitAmount: string;
      creditAmount: string;
      description?: string;
    }>;
  }
) {
  const [existingIdemp] = await tx
    .select()
    .from(journalEntries)
    .where(
      and(
        eq(journalEntries.organizationId, params.organizationId),
        eq(journalEntries.idempotencyKey, params.idempotencyKey)
      )
    )
    .limit(1);

  if (existingIdemp) {
    return existingIdemp;
  }

  const check = validateBalancedJournalLines(params.lines);
  if (!check.balanced) {
    throw new ValidationError(check.error ?? "Journal entry is not balanced.");
  }

  const periods = await tx
    .select()
    .from(financialPeriods)
    .where(eq(financialPeriods.organizationId, params.organizationId));

  const matchingPeriod = periods.find(
    (p) => params.postingDate >= p.startDate && params.postingDate <= p.endDate
  );

  if (matchingPeriod && matchingPeriod.status === "closed") {
    throw new ConflictError(
      `Financial period ${matchingPeriod.periodCode} is closed. Reopen it or post to an open period.`
    );
  }

  const orgAccounts = await tx
    .select()
    .from(financialAccounts)
    .where(eq(financialAccounts.organizationId, params.organizationId));
  const accountMap = new Map(orgAccounts.map((a) => [a.id, a]));

  for (const line of params.lines) {
    const acct = accountMap.get(line.accountId);
    if (!acct) {
      throw new NotFoundError(`Financial account ${line.accountId} not found in organization.`);
    }
    if (!acct.isActive) {
      throw new ValidationError(`Financial account ${acct.accountCode} is inactive.`);
    }
  }

  const entryNumber = await reserveFinanceSequence(tx, params.organizationId, "nextJournalSeq");
  const [entry] = await tx
    .insert(journalEntries)
    .values({
      organizationId: params.organizationId,
      periodId: matchingPeriod?.id ?? null,
      entryNumber,
      postingDate: params.postingDate,
      sourceModule: params.sourceModule,
      sourceRecordId: params.sourceRecordId ?? null,
      narration: params.narration,
      totalDebit: check.totalDebit,
      totalCredit: check.totalCredit,
      status: "posted",
      idempotencyKey: params.idempotencyKey,
      createdBy: params.actorUserId,
    })
    .returning();

  await tx.insert(journalEntryLines).values(
    params.lines.map((line) => ({
      organizationId: params.organizationId,
      journalEntryId: entry.id,
      accountId: line.accountId,
      debitAmount: formatScaledDecimal(parseScaledDecimal(line.debitAmount || "0", 2), 2),
      creditAmount: formatScaledDecimal(parseScaledDecimal(line.creditAmount || "0", 2), 2),
      description: line.description ?? null,
    }))
  );

  for (const line of params.lines) {
    const acct = accountMap.get(line.accountId)!;
    const current = parseScaledDecimal(acct.currentBalance, 2);
    const debit = parseScaledDecimal(line.debitAmount || "0", 2);
    const credit = parseScaledDecimal(line.creditAmount || "0", 2);
    const delta = isDebitNormalCategory(acct.category) ? debit - credit : credit - debit;
    const nextBalance = formatScaledDecimal(current + delta, 2);

    acct.currentBalance = nextBalance;
    await tx
      .update(financialAccounts)
      .set({ currentBalance: nextBalance })
      .where(eq(financialAccounts.id, acct.id));
  }

  await logFinanceAuditTx(
    tx,
    params.organizationId,
    "journal.posted",
    entry.id,
    params.actorUserId,
    { entryNumber, totalDebit: check.totalDebit, sourceModule: params.sourceModule }
  );

  return entry;
}

export async function getFinanceDashboard(ctx: FactoryContext) {
  const db = getDb();
  const orgId = ctx.organizationId;

  const [
    accounts,
    periods,
    allInvoices,
    payments,
    codCols,
    codRems,
    settlements,
    payables,
    receivables,
    expenses,
    refunds,
    journals,
    invBalances,
  ] = await Promise.all([
    db.select().from(financialAccounts).where(eq(financialAccounts.organizationId, orgId)),
    db.select().from(financialPeriods).where(eq(financialPeriods.organizationId, orgId)),
    db.select().from(invoices).where(eq(invoices.organizationId, orgId)),
    db.select().from(paymentTransactions).where(eq(paymentTransactions.organizationId, orgId)),
    db.select().from(codCollections).where(eq(codCollections.organizationId, orgId)),
    db.select().from(codRemittances).where(eq(codRemittances.organizationId, orgId)),
    db
      .select()
      .from(manufacturerSettlements)
      .where(eq(manufacturerSettlements.organizationId, orgId)),
    db.select().from(supplierPayables).where(eq(supplierPayables.organizationId, orgId)),
    db.select().from(customerReceivables).where(eq(customerReceivables.organizationId, orgId)),
    db.select().from(expenseRecords).where(eq(expenseRecords.organizationId, orgId)),
    db.select().from(refundRequests).where(eq(refundRequests.organizationId, orgId)),
    db
      .select()
      .from(journalEntries)
      .where(eq(journalEntries.organizationId, orgId))
      .orderBy(desc(journalEntries.createdAt))
      .limit(10),
    db
      .select({
        qty: inventoryBalances.availableQuantity,
        unitCost: inventoryItems.lastPurchaseCost,
      })
      .from(inventoryBalances)
      .innerJoin(inventoryItems, eq(inventoryBalances.inventoryItemId, inventoryItems.id))
      .where(eq(inventoryBalances.organizationId, orgId)),
  ]);

  let grossSales = BigInt(0);
  let totalGstCollected = BigInt(0);
  for (const inv of allInvoices) {
    grossSales += parseScaledDecimal(inv.taxableValue, 2);
    totalGstCollected +=
      parseScaledDecimal(inv.cgstAmount, 2) +
      parseScaledDecimal(inv.sgstAmount, 2) +
      parseScaledDecimal(inv.igstAmount, 2);
  }

  let totalPaymentsReceived = BigInt(0);
  for (const pay of payments) {
    if (pay.status === "captured") {
      totalPaymentsReceived += parseScaledDecimal(pay.amount, 2);
    }
  }

  let totalRefunds = BigInt(0);
  for (const ref of refunds) {
    if (ref.status === "completed" || ref.status === "reconciled") {
      totalRefunds += parseScaledDecimal(ref.refundAmount, 2);
    }
  }

  let operatingExpenses = BigInt(0);
  for (const exp of expenses) {
    if (exp.status === "approved") {
      operatingExpenses += parseScaledDecimal(exp.amount, 2);
    }
  }

  let outstandingReceivables = BigInt(0);
  for (const rec of receivables) {
    outstandingReceivables += parseScaledDecimal(rec.outstandingAmount, 2);
  }

  let outstandingPayables = BigInt(0);
  for (const pay of payables) {
    outstandingPayables += parseScaledDecimal(pay.outstandingAmount, 2);
  }

  const remittedCollectionIds = new Set(codRems.map((r) => r.codCollectionId));
  let pendingCodCollections = BigInt(0);
  for (const col of codCols) {
    if (!remittedCollectionIds.has(col.id)) {
      pendingCodCollections += parseScaledDecimal(col.collectedAmount, 2);
    }
  }

  let pendingSettlements = BigInt(0);
  let completedSettlements = BigInt(0);
  for (const stl of settlements) {
    if (stl.status === "paid" || stl.status === "reconciled" || stl.status === "closed") {
      completedSettlements += parseScaledDecimal(stl.netPayableAmount, 2);
    } else if (stl.status !== "cancelled_draft" && stl.status !== "reversed") {
      pendingSettlements += parseScaledDecimal(stl.netPayableAmount, 2);
    }
  }

  let cashAndBankBalance = BigInt(0);
  let cogs = BigInt(0);
  let inventoryGlBalance = BigInt(0);
  let commissionRevenue = BigInt(0);
  for (const acc of accounts) {
    if (acc.category === "asset" && (acc.subType === "cash" || acc.subType === "bank")) {
      cashAndBankBalance += parseScaledDecimal(acc.currentBalance, 2);
    }
    if (acc.category === "cogs") {
      cogs += parseScaledDecimal(acc.currentBalance, 2);
    }
    if (acc.accountCode === "1200" || acc.subType === "inventory") {
      inventoryGlBalance += parseScaledDecimal(acc.currentBalance, 2);
    }
    if (acc.accountCode === "4010" || acc.subType === "commission") {
      commissionRevenue += parseScaledDecimal(acc.currentBalance, 2);
    }
  }

  let inventoryOperationalValuation = BigInt(0);
  for (const row of invBalances) {
    const qty4 = parseScaledDecimal(row.qty ?? "0", 4);
    const cost2 = parseScaledDecimal(row.unitCost ?? "0", 2);
    inventoryOperationalValuation += (qty4 * cost2 + BigInt(5000)) / BigInt(10000);
  }

  const pnl = calculatePnlSummary({
    grossSales: formatScaledDecimal(grossSales, 2),
    discounts: "0.00",
    refunds: formatScaledDecimal(totalRefunds, 2),
    cogs: formatScaledDecimal(cogs, 2),
    operatingExpenses: formatScaledDecimal(operatingExpenses, 2),
  });

  return {
    kpis: {
      grossSales: formatScaledDecimal(grossSales, 2),
      netSales: pnl.netSales,
      platformCommissionRevenue: formatScaledDecimal(commissionRevenue, 2),
      totalPaymentsReceived: formatScaledDecimal(totalPaymentsReceived, 2),
      totalRefunds: formatScaledDecimal(totalRefunds, 2),
      totalGstCollected: formatScaledDecimal(totalGstCollected, 2),
      cogs: formatScaledDecimal(cogs, 2),
      operatingExpenses: formatScaledDecimal(operatingExpenses, 2),
      grossProfit: pnl.grossProfit,
      netProfit: pnl.netProfit,
      outstandingReceivables: formatScaledDecimal(outstandingReceivables, 2),
      outstandingPayables: formatScaledDecimal(outstandingPayables, 2),
      pendingCodCollections: formatScaledDecimal(pendingCodCollections, 2),
      pendingSettlements: formatScaledDecimal(pendingSettlements, 2),
      completedSettlements: formatScaledDecimal(completedSettlements, 2),
      cashAndBankBalance: formatScaledDecimal(cashAndBankBalance, 2),
      inventoryOperationalValuation: formatScaledDecimal(inventoryOperationalValuation, 2),
      inventoryGlBalance: formatScaledDecimal(inventoryGlBalance, 2),
    },
    counts: {
      accounts: accounts.length,
      openPeriods: periods.filter((p) => p.status === "open").length,
      invoices: allInvoices.length,
      settlements: settlements.length,
      expenses: expenses.length,
      refunds: refunds.length,
    },
    recentJournals: journals,
  };
}

export async function listFinancialAccounts(ctx: FactoryContext) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const accounts = await ensureDefaultAccountsTx(tx, ctx.organizationId);
    return accounts.sort((a, b) => a.accountCode.localeCompare(b.accountCode));
  });
}

export async function createFinancialAccount(ctx: FactoryContext, input: unknown) {
  const parsed = createFinancialAccountSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid financial account.");
  }
  const data = parsed.data;
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(financialAccounts)
      .where(
        and(
          eq(financialAccounts.organizationId, ctx.organizationId),
          eq(financialAccounts.accountCode, data.code)
        )
      )
      .limit(1);

    if (existing) {
      throw new ConflictError(`Account code ${data.code} already exists.`);
    }

    const [row] = await tx
      .insert(financialAccounts)
      .values({
        organizationId: ctx.organizationId,
        accountCode: data.code,
        name: data.name,
        category: data.category,
        subType: data.subCategory ?? "general",
        currentBalance: formatScaledDecimal(parseScaledDecimal(data.openingBalance, 2), 2),
        isSystem: false,
        isActive: true,
      })
      .returning();

    await logFinanceAuditTx(tx, ctx.organizationId, "account.created", row.id, ctx.user.userId, {
      accountCode: row.accountCode,
      category: row.category,
    });

    return row;
  });

  await recordSecurityEvent({
    eventType: "finance.account.created",
    actorUserId: ctx.user.userId,
    organizationId: ctx.organizationId,
    targetId: created.id,
    outcome: "success",
  });

  revalidatePath("/factory/accounts");
  revalidatePath("/factory/accounts/chart-of-accounts");
  return created;
}

export async function listFinancialPeriods(ctx: FactoryContext) {
  const db = getDb();
  return db
    .select()
    .from(financialPeriods)
    .where(eq(financialPeriods.organizationId, ctx.organizationId))
    .orderBy(desc(financialPeriods.startDate));
}

export async function createFinancialPeriod(ctx: FactoryContext, input: unknown) {
  const parsed = createFinancialPeriodSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid financial period.");
  }
  const data = parsed.data;
  if (data.endDate < data.startDate) {
    throw new ValidationError("End date must be on or after start date.");
  }

  const db = getDb();
  const created = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(financialPeriods)
      .where(
        and(
          eq(financialPeriods.organizationId, ctx.organizationId),
          eq(financialPeriods.periodCode, data.code)
        )
      )
      .limit(1);

    if (existing) {
      throw new ConflictError(`Period ${data.code} already exists.`);
    }

    const [row] = await tx
      .insert(financialPeriods)
      .values({
        organizationId: ctx.organizationId,
        periodCode: data.code,
        fiscalYear: data.fiscalYear,
        startDate: data.startDate,
        endDate: data.endDate,
        status: "open",
      })
      .returning();

    return row;
  });

  revalidatePath("/factory/accounts/periods");
  return created;
}

export async function toggleFinancialPeriodStatus(
  ctx: FactoryContext,
  periodId: string,
  input: unknown
) {
  const parsed = closeReopenPeriodSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid period action.");
  }
  const data = parsed.data;
  const db = getDb();

  const updated = await db.transaction(async (tx) => {
    const [period] = await tx
      .select()
      .from(financialPeriods)
      .where(
        and(
          eq(financialPeriods.id, periodId),
          eq(financialPeriods.organizationId, ctx.organizationId)
        )
      )
      .limit(1);

    if (!period) {
      throw new NotFoundError("Financial period not found.");
    }

    const nextStatus = data.action === "close" ? "closed" : "open";
    const [row] = await tx
      .update(financialPeriods)
      .set({
        status: nextStatus,
        closedBy: data.action === "close" ? ctx.user.userId : period.closedBy,
        closedAt: data.action === "close" ? new Date() : null,
        reopenReason:
          data.action === "reopen" ? (data.notes ?? "Authorized reopen") : period.reopenReason,
      })
      .where(eq(financialPeriods.id, period.id))
      .returning();

    await logFinanceAuditTx(
      tx,
      ctx.organizationId,
      `period.${data.action}`,
      period.id,
      ctx.user.userId,
      { periodCode: period.periodCode, notes: data.notes }
    );

    return row;
  });

  revalidatePath("/factory/accounts/periods");
  return updated;
}

export async function listJournalEntries(ctx: FactoryContext) {
  const db = getDb();
  const entries = await db
    .select()
    .from(journalEntries)
    .where(eq(journalEntries.organizationId, ctx.organizationId))
    .orderBy(desc(journalEntries.createdAt))
    .limit(100);

  const lines = await db
    .select()
    .from(journalEntryLines)
    .where(eq(journalEntryLines.organizationId, ctx.organizationId));

  const linesByEntry = new Map<string, typeof lines>();
  for (const l of lines) {
    const arr = linesByEntry.get(l.journalEntryId) ?? [];
    arr.push(l);
    linesByEntry.set(l.journalEntryId, arr);
  }

  return entries.map((e) => ({
    ...e,
    lines: linesByEntry.get(e.id) ?? [],
  }));
}

export async function postJournalEntry(ctx: FactoryContext, input: unknown) {
  const parsed = createJournalEntrySchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid journal entry.");
  }
  const data = parsed.data;
  const db = getDb();

  const entry = await db.transaction(async (tx) => {
    return postBalancedJournalTx(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.user.userId,
      postingDate: data.entryDate,
      sourceModule: data.referenceType,
      sourceRecordId: data.referenceId ?? data.referenceCode,
      narration: data.description,
      idempotencyKey: data.idempotencyKey ?? `jrn_${crypto.randomUUID()}`,
      lines: data.lines.map((l) => ({
        accountId: l.accountId,
        debitAmount: l.debitAmount,
        creditAmount: l.creditAmount,
        description: l.description,
      })),
    });
  });

  revalidatePath("/factory/accounts");
  revalidatePath("/factory/accounts/journals");
  revalidatePath("/factory/accounts/chart-of-accounts");
  return entry;
}

export async function reverseJournalEntry(
  ctx: FactoryContext,
  journalEntryId: string,
  input: unknown
) {
  const parsed = reverseJournalEntrySchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid reversal payload.");
  }
  const data = parsed.data;
  const db = getDb();

  const reversal = await db.transaction(async (tx) => {
    const [original] = await tx
      .select()
      .from(journalEntries)
      .where(
        and(
          eq(journalEntries.id, journalEntryId),
          eq(journalEntries.organizationId, ctx.organizationId)
        )
      )
      .limit(1);

    if (!original) {
      throw new NotFoundError("Journal entry not found.");
    }
    if (original.status === "reversed") {
      throw new ConflictError("Journal entry has already been reversed.");
    }

    const origLines = await tx
      .select()
      .from(journalEntryLines)
      .where(eq(journalEntryLines.journalEntryId, original.id));

    const reversalEntry = await postBalancedJournalTx(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.user.userId,
      postingDate: data.reversalDate,
      sourceModule: "reversal",
      sourceRecordId: original.id,
      narration: `Reversal of ${original.entryNumber}: ${data.reason}`,
      idempotencyKey: `rev_${original.id}`,
      lines: origLines.map((l) => ({
        accountId: l.accountId,
        debitAmount: l.creditAmount,
        creditAmount: l.debitAmount,
        description: `Reversal: ${l.description ?? original.narration}`,
      })),
    });

    await tx
      .update(journalEntries)
      .set({ status: "reversed", reversedEntryId: reversalEntry.id })
      .where(eq(journalEntries.id, original.id));

    return reversalEntry;
  });

  revalidatePath("/factory/accounts/journals");
  revalidatePath("/factory/accounts/chart-of-accounts");
  return reversal;
}

export async function listTaxConfigurations(ctx: FactoryContext) {
  const db = getDb();
  return db
    .select()
    .from(taxConfigurations)
    .where(eq(taxConfigurations.organizationId, ctx.organizationId))
    .orderBy(desc(taxConfigurations.createdAt));
}

export async function createTaxConfiguration(ctx: FactoryContext, input: unknown) {
  const parsed = createTaxConfigSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid tax configuration.");
  }
  const data = parsed.data;
  const db = getDb();

  const [created] = await db
    .insert(taxConfigurations)
    .values({
      organizationId: ctx.organizationId,
      legalName: data.name,
      gstin: data.code,
      stateCode: data.hsnSacCode ?? "27",
      registeredAddress: data.taxTreatment,
      defaultGstRatePercent: formatScaledDecimal(parseScaledDecimal(data.gstRatePercent, 2), 2),
      effectiveFrom: data.effectiveFrom,
      isActive: true,
    })
    .returning();

  revalidatePath("/factory/accounts/tax");
  return created;
}

export async function listInvoices(ctx: FactoryContext) {
  const db = getDb();
  const invs = await db
    .select()
    .from(invoices)
    .where(eq(invoices.organizationId, ctx.organizationId))
    .orderBy(desc(invoices.createdAt))
    .limit(100);

  const crNotes = await db
    .select()
    .from(creditNotes)
    .where(eq(creditNotes.organizationId, ctx.organizationId))
    .orderBy(desc(creditNotes.createdAt));

  const drNotes = await db
    .select()
    .from(debitNotes)
    .where(eq(debitNotes.organizationId, ctx.organizationId))
    .orderBy(desc(debitNotes.createdAt));

  return { invoices: invs, creditNotes: crNotes, debitNotes: drNotes };
}

export async function issueInvoice(ctx: FactoryContext, input: unknown) {
  const parsed = createInvoiceSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid invoice payload.");
  }
  const data = parsed.data;
  const db = getDb();

  const result = await db.transaction(async (tx) => {
    const accounts = await ensureDefaultAccountsTx(tx, ctx.organizationId);
    const byCode = new Map(accounts.map((a) => [a.accountCode, a]));

    const computedLines = data.lines.map((line) => {
      const gst = calculateGstBreakdown({
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        discountAmount: line.discountAmount,
        gstRatePercent: line.gstRatePercent,
        sellerStateCode: data.sellerStateCode,
        buyerStateCode: data.buyerStateCode,
        taxTreatment: line.taxTreatment,
      });
      return { raw: line, gst };
    });

    let taxableTotal = BigInt(0);
    let cgstTotal = BigInt(0);
    let sgstTotal = BigInt(0);
    let igstTotal = BigInt(0);
    let grandTotal = BigInt(0);

    for (const item of computedLines) {
      taxableTotal += parseScaledDecimal(item.gst.taxableValue, 2);
      cgstTotal += parseScaledDecimal(item.gst.cgstAmount, 2);
      sgstTotal += parseScaledDecimal(item.gst.sgstAmount, 2);
      igstTotal += parseScaledDecimal(item.gst.igstAmount, 2);
      grandTotal += parseScaledDecimal(item.gst.lineTotal, 2);
    }

    const isInterState =
      data.sellerStateCode.trim().toUpperCase() !== data.buyerStateCode.trim().toUpperCase();
    const invoiceNumber = await reserveFinanceSequence(tx, ctx.organizationId, "nextInvoiceSeq");
    const idempotencyKey = `inv_${data.orderId ?? invoiceNumber}_${crypto.randomUUID()}`;

    const [createdInvoice] = await tx
      .insert(invoices)
      .values({
        organizationId: ctx.organizationId,
        customerId: data.customerId ?? null,
        invoiceNumber,
        invoiceType: data.invoiceType,
        invoiceDate: data.issueDate,
        sourceOrderNumber: data.orderId ?? invoiceNumber,
        sellerLegalName: ctx.organizationName,
        sellerGstin: "UNREGISTERED",
        sellerStateCode: data.sellerStateCode,
        buyerName: data.buyerName,
        buyerGstin: data.buyerGstin ?? null,
        placeOfSupplyStateCode: data.buyerStateCode,
        isInterState,
        taxableValue: formatScaledDecimal(taxableTotal, 2),
        cgstAmount: formatScaledDecimal(cgstTotal, 2),
        sgstAmount: formatScaledDecimal(sgstTotal, 2),
        igstAmount: formatScaledDecimal(igstTotal, 2),
        shippingCharge: "0.00",
        totalAmount: formatScaledDecimal(grandTotal, 2),
        paidAmount: "0.00",
        status: data.issueImmediately ? "issued" : "draft",
        idempotencyKey,
      })
      .returning();

    await tx.insert(invoiceLines).values(
      computedLines.map(({ raw, gst }) => ({
        organizationId: ctx.organizationId,
        invoiceId: createdInvoice.id,
        description: raw.description,
        hsnSacCode: raw.hsnSacCode ?? null,
        quantity: raw.quantity,
        unitPrice: raw.unitPrice,
        discountAmount: gst.discountAmount,
        taxableValue: gst.taxableValue,
        gstRatePercent: raw.gstRatePercent,
        cgstAmount: gst.cgstAmount,
        sgstAmount: gst.sgstAmount,
        igstAmount: gst.igstAmount,
        lineTotal: gst.lineTotal,
      }))
    );

    if (data.issueImmediately && grandTotal > BigInt(0)) {
      await tx.insert(customerReceivables).values({
        organizationId: ctx.organizationId,
        customerId: data.customerId ?? null,
        invoiceId: createdInvoice.id,
        totalAmount: createdInvoice.totalAmount,
        receivedAmount: "0.00",
        outstandingAmount: createdInvoice.totalAmount,
        dueDate: data.dueDate ?? data.issueDate,
        status: "open",
      });

      const arAcc = byCode.get("1100");
      const salesAcc = byCode.get("4000");
      const cgstAcc = byCode.get("2100");
      const sgstAcc = byCode.get("2101");
      const igstAcc = byCode.get("2102");

      if (arAcc && salesAcc) {
        const journalLines: Array<{
          accountId: string;
          debitAmount: string;
          creditAmount: string;
          description: string;
        }> = [
          {
            accountId: arAcc.id,
            debitAmount: createdInvoice.totalAmount,
            creditAmount: "0.00",
            description: `Receivable for ${invoiceNumber}`,
          },
          {
            accountId: salesAcc.id,
            debitAmount: "0.00",
            creditAmount: createdInvoice.taxableValue,
            description: `Sales revenue ${invoiceNumber}`,
          },
        ];
        if (cgstTotal > BigInt(0) && cgstAcc) {
          journalLines.push({
            accountId: cgstAcc.id,
            debitAmount: "0.00",
            creditAmount: createdInvoice.cgstAmount,
            description: `Output CGST ${invoiceNumber}`,
          });
        }
        if (sgstTotal > BigInt(0) && sgstAcc) {
          journalLines.push({
            accountId: sgstAcc.id,
            debitAmount: "0.00",
            creditAmount: createdInvoice.sgstAmount,
            description: `Output SGST ${invoiceNumber}`,
          });
        }
        if (igstTotal > BigInt(0) && igstAcc) {
          journalLines.push({
            accountId: igstAcc.id,
            debitAmount: "0.00",
            creditAmount: createdInvoice.igstAmount,
            description: `Output IGST ${invoiceNumber}`,
          });
        }

        await postBalancedJournalTx(tx, {
          organizationId: ctx.organizationId,
          actorUserId: ctx.user.userId,
          postingDate: data.issueDate,
          sourceModule: "invoice",
          sourceRecordId: createdInvoice.id,
          narration: `GST Invoice ${invoiceNumber} issued to ${data.buyerName}`,
          idempotencyKey: `jrn_inv_${createdInvoice.id}`,
          lines: journalLines,
        });
      }
    }

    return createdInvoice;
  });

  revalidatePath("/factory/accounts");
  revalidatePath("/factory/accounts/invoices");
  revalidatePath("/factory/accounts/receivables");
  return result;
}

export async function issueCreditOrDebitNote(ctx: FactoryContext, input: unknown) {
  const parsed = createCreditOrDebitNoteSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid note payload.");
  }
  const data = parsed.data;
  const db = getDb();

  const gst = calculateGstBreakdown({
    quantity: "1",
    unitPrice: data.taxableAmount,
    gstRatePercent: data.gstRatePercent,
    sellerStateCode: data.sellerStateCode,
    buyerStateCode: data.buyerStateCode,
    taxTreatment: "taxable",
  });

  return db.transaction(async (tx) => {
    const seqNum = await reserveFinanceSequence(tx, ctx.organizationId, "nextCreditNoteSeq");
    if (data.noteType === "credit_note") {
      const [note] = await tx
        .insert(creditNotes)
        .values({
          organizationId: ctx.organizationId,
          invoiceId: data.invoiceId ?? null,
          creditNoteNumber: seqNum,
          amount: gst.lineTotal,
          reason: data.reason,
        })
        .returning();
      return { noteType: "credit_note" as const, note };
    }
    const [note] = await tx
      .insert(debitNotes)
      .values({
        organizationId: ctx.organizationId,
        debitNoteNumber: seqNum.replace("CRN", "DRN"),
        amount: gst.lineTotal,
        reason: data.reason,
      })
      .returning();
    return { noteType: "debit_note" as const, note };
  });
}

export async function listPaymentsAndSettlements(ctx: FactoryContext) {
  const db = getDb();
  const [transactions, settlements] = await Promise.all([
    db
      .select()
      .from(paymentTransactions)
      .where(eq(paymentTransactions.organizationId, ctx.organizationId))
      .orderBy(desc(paymentTransactions.createdAt))
      .limit(100),
    db
      .select()
      .from(gatewaySettlements)
      .where(eq(gatewaySettlements.organizationId, ctx.organizationId))
      .orderBy(desc(gatewaySettlements.settledAt))
      .limit(100),
  ]);
  return { transactions, settlements };
}

export async function recordPaymentTransaction(ctx: FactoryContext, input: unknown) {
  const parsed = recordPaymentTransactionSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid payment transaction.");
  }
  const data = parsed.data;
  const db = getDb();

  const txRow = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(paymentTransactions)
      .where(
        and(
          eq(paymentTransactions.organizationId, ctx.organizationId),
          eq(paymentTransactions.idempotencyKey, data.idempotencyKey)
        )
      )
      .limit(1);

    if (existing) {
      return existing;
    }

    const paymentNumber = await reserveFinanceSequence(tx, ctx.organizationId, "nextPaymentSeq");
    const [created] = await tx
      .insert(paymentTransactions)
      .values({
        organizationId: ctx.organizationId,
        paymentNumber,
        gateway: data.paymentMethod,
        gatewayPaymentId: data.gatewayPaymentId ?? null,
        gatewayOrderId: data.gatewayOrderId ?? null,
        sourceOrderNumber: data.orderId ?? data.invoiceId ?? paymentNumber,
        amount: data.amount,
        gatewayFee: data.gatewayFeeAmount,
        gatewayTax: data.gatewayGstAmount,
        status: data.status,
        settlementStatus: data.status === "captured" ? "pending_settlement" : "not_applicable",
        idempotencyKey: data.idempotencyKey,
      })
      .returning();

    if (data.status === "captured") {
      const accounts = await ensureDefaultAccountsTx(tx, ctx.organizationId);
      const byCode = new Map(accounts.map((a) => [a.accountCode, a]));
      const clearingOrBank =
        data.paymentMethod === "razorpay"
          ? byCode.get("1020")
          : data.bankAccountId
            ? accounts.find((a) => a.id === data.bankAccountId)
            : byCode.get("1010");
      const arAcc = byCode.get("1100");
      if (clearingOrBank && arAcc) {
        await postBalancedJournalTx(tx, {
          organizationId: ctx.organizationId,
          actorUserId: ctx.user.userId,
          postingDate: (data.paidAt ?? new Date().toISOString()).slice(0, 10),
          sourceModule: "payment",
          sourceRecordId: created.id,
          narration: `Payment ${paymentNumber} (${data.paymentMethod})`,
          idempotencyKey: `jrn_pay_${created.id}`,
          lines: [
            {
              accountId: clearingOrBank.id,
              debitAmount: data.amount,
              creditAmount: "0.00",
              description: `Receipt ${paymentNumber}`,
            },
            {
              accountId: arAcc.id,
              debitAmount: "0.00",
              creditAmount: data.amount,
              description: `Customer credit ${paymentNumber}`,
            },
          ],
        });
      }
    }

    return created;
  });

  revalidatePath("/factory/accounts");
  revalidatePath("/factory/accounts/payments");
  return txRow;
}

export async function recordGatewaySettlement(ctx: FactoryContext, input: unknown) {
  const parsed = recordGatewaySettlementSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid gateway settlement.");
  }
  const data = parsed.data;
  const netCalc = calculateGatewayNetSettlement({
    grossAmount: data.grossAmount,
    gatewayFeeAmount: data.gatewayFeeAmount,
    gatewayGstAmount: data.gatewayGstAmount,
    tdsAmount: data.tdsAmount,
  });

  const db = getDb();
  return db.transaction(async (tx) => {
    const accounts = await ensureDefaultAccountsTx(tx, ctx.organizationId);
    const byCode = new Map(accounts.map((a) => [a.accountCode, a]));
    const bankAcc =
      (data.bankAccountId ? accounts.find((a) => a.id === data.bankAccountId) : null) ??
      byCode.get("1010");
    const clearingAcc = byCode.get("1020");
    const feeAcc = byCode.get("6010");

    const targetTxId = data.reconciledTransactionIds?.[0];
    let resolvedTxId = targetTxId;
    if (!resolvedTxId) {
      const [firstPay] = await tx
        .select()
        .from(paymentTransactions)
        .where(eq(paymentTransactions.organizationId, ctx.organizationId))
        .limit(1);
      if (!firstPay) {
        throw new ValidationError("No payment transaction available to link gateway settlement.");
      }
      resolvedTxId = firstPay.id;
    }

    const [created] = await tx
      .insert(gatewaySettlements)
      .values({
        organizationId: ctx.organizationId,
        paymentTransactionId: resolvedTxId,
        gatewaySettlementRef: data.gatewaySettlementId,
        grossAmount: netCalc.grossAmount,
        deductionsAmount: netCalc.totalDeductions,
        netSettledAmount: netCalc.netSettlementAmount,
      })
      .returning();

    if (bankAcc && clearingAcc && feeAcc) {
      const lines: Array<{
        accountId: string;
        debitAmount: string;
        creditAmount: string;
        description: string;
      }> = [
        {
          accountId: bankAcc.id,
          debitAmount: netCalc.netSettlementAmount,
          creditAmount: "0.00",
          description: `Gateway net payout ${data.gatewaySettlementId}`,
        },
        {
          accountId: clearingAcc.id,
          debitAmount: "0.00",
          creditAmount: netCalc.grossAmount,
          description: `Clear Razorpay receivable ${data.gatewaySettlementId}`,
        },
      ];
      if (parseScaledDecimal(netCalc.totalDeductions, 2) > BigInt(0)) {
        lines.push({
          accountId: feeAcc.id,
          debitAmount: netCalc.totalDeductions,
          creditAmount: "0.00",
          description: `Gateway fees & GST ${data.gatewaySettlementId}`,
        });
      }

      await postBalancedJournalTx(tx, {
        organizationId: ctx.organizationId,
        actorUserId: ctx.user.userId,
        postingDate: data.settlementDate,
        sourceModule: "gateway_settlement",
        sourceRecordId: created.id,
        narration: `Gateway settlement ${data.gatewaySettlementId}`,
        idempotencyKey: `jrn_gw_${data.gatewaySettlementId}`,
        lines,
      });
    }

    return created;
  });
}

export async function listCodRemittances(ctx: FactoryContext) {
  const db = getDb();
  const [collections, remittances] = await Promise.all([
    db
      .select()
      .from(codCollections)
      .where(eq(codCollections.organizationId, ctx.organizationId))
      .orderBy(desc(codCollections.collectedAt))
      .limit(100),
    db
      .select()
      .from(codRemittances)
      .where(eq(codRemittances.organizationId, ctx.organizationId))
      .orderBy(desc(codRemittances.remittedAt))
      .limit(100),
  ]);
  return { collections, remittances };
}

export async function recordCodRemittance(ctx: FactoryContext, input: unknown) {
  const parsed = recordCodRemittanceSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid COD remittance.");
  }
  const data = parsed.data;
  const db = getDb();

  const row = await db.transaction(async (tx) => {
    const [col] = await tx
      .select()
      .from(codCollections)
      .where(eq(codCollections.organizationId, ctx.organizationId))
      .limit(1);

    if (!col) {
      throw new NotFoundError("No COD collection record found to remit.");
    }

    const idempotencyKey = `cod_rem_${col.id}_${data.utrReference ?? Date.now()}`;
    const [existing] = await tx
      .select()
      .from(codRemittances)
      .where(eq(codRemittances.codCollectionId, col.id))
      .limit(1);

    if (existing) {
      throw new ConflictError("This COD collection has already been remitted.");
    }

    const [created] = await tx
      .insert(codRemittances)
      .values({
        organizationId: ctx.organizationId,
        codCollectionId: col.id,
        remittedAmount: data.remittedAmount,
        bankReference: data.utrReference ?? "COD-BANK-REF",
        idempotencyKey,
      })
      .returning();

    const accounts = await ensureDefaultAccountsTx(tx, ctx.organizationId);
    const byCode = new Map(accounts.map((a) => [a.accountCode, a]));
    const bankAcc =
      (data.bankAccountId ? accounts.find((a) => a.id === data.bankAccountId) : null) ??
      byCode.get("1010");
    const codAcc = byCode.get("1030");

    if (bankAcc && codAcc) {
      await postBalancedJournalTx(tx, {
        organizationId: ctx.organizationId,
        actorUserId: ctx.user.userId,
        postingDate: data.remittanceDate ?? data.collectionDate,
        sourceModule: "cod_remittance",
        sourceRecordId: created.id,
        narration: `COD remittance from ${data.deliveryPartnerName}`,
        idempotencyKey: `jrn_cod_${created.id}`,
        lines: [
          {
            accountId: bankAcc.id,
            debitAmount: data.remittedAmount,
            creditAmount: "0.00",
            description: `Bank deposit for COD`,
          },
          {
            accountId: codAcc.id,
            debitAmount: "0.00",
            creditAmount: data.remittedAmount,
            description: `Clear COD receivable`,
          },
        ],
      });
    }

    return created;
  });

  revalidatePath("/factory/accounts");
  revalidatePath("/factory/accounts/cod");
  return row;
}

export async function listCommissions(ctx: FactoryContext) {
  const db = getDb();
  const [rules, records] = await Promise.all([
    db
      .select()
      .from(commissionRules)
      .where(eq(commissionRules.organizationId, ctx.organizationId))
      .orderBy(desc(commissionRules.createdAt)),
    db
      .select()
      .from(commissionRecords)
      .where(eq(commissionRecords.organizationId, ctx.organizationId))
      .orderBy(desc(commissionRecords.createdAt))
      .limit(100),
  ]);
  return { rules, records };
}

export async function createCommissionRule(ctx: FactoryContext, input: unknown) {
  const parsed = createCommissionRuleSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid commission rule.");
  }
  const data = parsed.data;
  const db = getDb();

  const [rule] = await db
    .insert(commissionRules)
    .values({
      organizationId: ctx.organizationId,
      name: data.name,
      commissionType: data.commissionType,
      rateValue: data.commissionType === "fixed_per_order" ? data.fixedAmount : data.ratePercent,
      calculationBasis:
        data.commissionBase === "net_of_tax" ? "tax_exclusive_product_value" : "gross_order_value",
      effectiveFrom: data.effectiveFrom,
      isActive: true,
    })
    .returning();

  revalidatePath("/factory/accounts/commissions");
  return rule;
}

export async function calculateAndRecordOrderCommission(
  ctx: FactoryContext,
  params: {
    sourceOrderNumber: string;
    grossOrderAmount: string;
    taxAmount: string;
    ratePercent: string;
    sellerOfRecord: "packntry_own" | "third_party_manufacturer";
  }
) {
  const calc = calculateCommissionAndRevenue({
    grossOrderAmount: params.grossOrderAmount,
    taxAmount: params.taxAmount,
    commissionBase: "net_of_tax",
    commissionType: "percentage",
    commissionRatePercent: params.ratePercent,
    sellerOfRecord: params.sellerOfRecord,
  });

  const db = getDb();
  const [record] = await db
    .insert(commissionRecords)
    .values({
      organizationId: ctx.organizationId,
      sourceOrderNumber: params.sourceOrderNumber,
      eligibleBaseAmount: calc.baseAmount,
      commissionRatePercent: params.ratePercent,
      commissionAmount: calc.commissionAmount,
      sellerOfRecord: params.sellerOfRecord,
    })
    .returning();

  return { record, calc };
}

export async function listManufacturerSettlements(ctx: FactoryContext) {
  const db = getDb();
  const [settlements, lines] = await Promise.all([
    db
      .select()
      .from(manufacturerSettlements)
      .where(eq(manufacturerSettlements.organizationId, ctx.organizationId))
      .orderBy(desc(manufacturerSettlements.createdAt))
      .limit(100),
    db.select().from(settlementLines).where(eq(settlementLines.organizationId, ctx.organizationId)),
  ]);
  return { settlements, lines };
}

export async function createManufacturerSettlement(ctx: FactoryContext, input: unknown) {
  const parsed = createSettlementSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid settlement payload.");
  }
  const data = parsed.data;
  const calc = calculateSettlementPayable({
    grossSalesAmount: data.grossSalesAmount,
    commissionAmount: data.commissionAmount,
    shippingDeduction: data.shippingDeduction,
    refundDeduction: data.refundDeduction,
    tdsDeduction: data.tdsDeduction,
    adjustmentAmount: data.adjustmentAmount,
  });

  const db = getDb();
  const created = await db.transaction(async (tx) => {
    const settlementNumber = await reserveFinanceSequence(
      tx,
      ctx.organizationId,
      "nextSettlementSeq"
    );
    const totalAdjustments = formatScaledDecimal(
      parseScaledDecimal(data.shippingDeduction, 2) +
        parseScaledDecimal(data.tdsDeduction, 2) -
        parseScaledDecimal(data.adjustmentAmount, 2),
      2
    );

    const [row] = await tx
      .insert(manufacturerSettlements)
      .values({
        organizationId: ctx.organizationId,
        settlementNumber,
        cycleType: "weekly",
        periodStartDate: data.periodStart,
        periodEndDate: data.periodEnd,
        grossEligibleAmount: data.grossSalesAmount,
        commissionDeduction: data.commissionAmount,
        refundDeduction: data.refundDeduction,
        expenseAdjustment: totalAdjustments,
        netPayableAmount: calc.netPayableAmount,
        status: "draft_statement",
        idempotencyKey: `stl_${settlementNumber}_${crypto.randomUUID()}`,
      })
      .returning();

    if (data.orderIds && data.orderIds.length > 0) {
      for (const orderRef of data.orderIds) {
        const [dup] = await tx
          .select()
          .from(settlementLines)
          .where(
            and(
              eq(settlementLines.organizationId, ctx.organizationId),
              eq(settlementLines.sourceOrderNumber, orderRef)
            )
          )
          .limit(1);
        if (dup) {
          throw new ConflictError(`Order ${orderRef} is already included in a settlement.`);
        }
        await tx.insert(settlementLines).values({
          organizationId: ctx.organizationId,
          settlementId: row.id,
          sourceOrderNumber: orderRef,
          orderAmount: data.grossSalesAmount,
          commissionAmount: data.commissionAmount,
          netAmount: calc.netPayableAmount,
        });
      }
    }

    return row;
  });

  revalidatePath("/factory/accounts/settlements");
  return created;
}

export async function updateManufacturerSettlementStatus(
  ctx: FactoryContext,
  settlementId: string,
  input: unknown
) {
  const parsed = updateSettlementStatusSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid settlement update.");
  }
  const data = parsed.data;
  const db = getDb();

  const updated = await db.transaction(async (tx) => {
    const [stl] = await tx
      .select()
      .from(manufacturerSettlements)
      .where(
        and(
          eq(manufacturerSettlements.id, settlementId),
          eq(manufacturerSettlements.organizationId, ctx.organizationId)
        )
      )
      .limit(1);

    if (!stl) {
      throw new NotFoundError("Manufacturer settlement not found.");
    }

    const [row] = await tx
      .update(manufacturerSettlements)
      .set({
        status: data.status,
        payoutReference: data.payoutReference ?? stl.payoutReference,
        approvedBy: data.status === "approved" ? ctx.user.userId : stl.approvedBy,
      })
      .where(eq(manufacturerSettlements.id, stl.id))
      .returning();

    if (data.status === "paid" && stl.status !== "paid") {
      const accounts = await ensureDefaultAccountsTx(tx, ctx.organizationId);
      const byCode = new Map(accounts.map((a) => [a.accountCode, a]));
      const stlPayableAcc = byCode.get("2010");
      const bankAcc =
        (data.bankAccountId ? accounts.find((a) => a.id === data.bankAccountId) : null) ??
        byCode.get("1010");

      if (stlPayableAcc && bankAcc) {
        await postBalancedJournalTx(tx, {
          organizationId: ctx.organizationId,
          actorUserId: ctx.user.userId,
          postingDate: new Date().toISOString().slice(0, 10),
          sourceModule: "settlement_payout",
          sourceRecordId: stl.id,
          narration: `Settlement payout ${stl.settlementNumber}`,
          idempotencyKey: `jrn_stl_pay_${stl.id}`,
          lines: [
            {
              accountId: stlPayableAcc.id,
              debitAmount: stl.netPayableAmount,
              creditAmount: "0.00",
              description: `Clear settlement payable ${stl.settlementNumber}`,
            },
            {
              accountId: bankAcc.id,
              debitAmount: "0.00",
              creditAmount: stl.netPayableAmount,
              description: `Bank payout ${data.payoutReference ?? stl.settlementNumber}`,
            },
          ],
        });
      }
    }

    return row;
  });

  revalidatePath("/factory/accounts");
  revalidatePath("/factory/accounts/settlements");
  return updated;
}

export async function listExpenses(ctx: FactoryContext) {
  const db = getDb();
  return db
    .select()
    .from(expenseRecords)
    .where(eq(expenseRecords.organizationId, ctx.organizationId))
    .orderBy(desc(expenseRecords.createdAt))
    .limit(100);
}

export async function createExpense(ctx: FactoryContext, input: unknown) {
  const parsed = createExpenseSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid expense payload.");
  }
  const data = parsed.data;
  const totalAmount = formatScaledDecimal(
    parseScaledDecimal(data.taxableAmount, 2) + parseScaledDecimal(data.gstAmount, 2),
    2
  );
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    const expenseNumber = await reserveFinanceSequence(tx, ctx.organizationId, "nextExpenseSeq");
    const [row] = await tx
      .insert(expenseRecords)
      .values({
        organizationId: ctx.organizationId,
        expenseNumber,
        category: data.category,
        amount: totalAmount,
        expenseDate: data.expenseDate,
        paymentMethod: "bank",
        description: `${data.vendorName}: ${data.description}`,
        status: data.autoApproveAndPost ? "approved" : "pending_approval",
        idempotencyKey: `exp_${expenseNumber}_${crypto.randomUUID()}`,
      })
      .returning();

    if (data.autoApproveAndPost) {
      const accounts = await ensureDefaultAccountsTx(tx, ctx.organizationId);
      const byCode = new Map(accounts.map((a) => [a.accountCode, a]));
      const expAcc =
        (data.expenseAccountId ? accounts.find((a) => a.id === data.expenseAccountId) : null) ??
        byCode.get("6000");
      const payAcc =
        (data.paymentAccountId ? accounts.find((a) => a.id === data.paymentAccountId) : null) ??
        byCode.get("1010");

      if (expAcc && payAcc) {
        await postBalancedJournalTx(tx, {
          organizationId: ctx.organizationId,
          actorUserId: ctx.user.userId,
          postingDate: data.expenseDate,
          sourceModule: "expense",
          sourceRecordId: row.id,
          narration: `Expense ${expenseNumber}: ${data.description}`,
          idempotencyKey: `jrn_exp_${row.id}`,
          lines: [
            {
              accountId: expAcc.id,
              debitAmount: totalAmount,
              creditAmount: "0.00",
              description: row.description,
            },
            {
              accountId: payAcc.id,
              debitAmount: "0.00",
              creditAmount: totalAmount,
              description: `Paid ${expenseNumber}`,
            },
          ],
        });
      }
    }

    return row;
  });

  revalidatePath("/factory/accounts");
  revalidatePath("/factory/accounts/expenses");
  return created;
}

export async function listRefunds(ctx: FactoryContext) {
  const db = getDb();
  return db
    .select()
    .from(refundRequests)
    .where(eq(refundRequests.organizationId, ctx.organizationId))
    .orderBy(desc(refundRequests.createdAt))
    .limit(100);
}

export async function createRefundRequest(ctx: FactoryContext, input: unknown) {
  const parsed = createRefundRequestSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid refund request.");
  }
  const data = parsed.data;
  const db = getDb();

  const created = await db.transaction(async (tx) => {
    if (!data.paymentTransactionId) {
      throw new ValidationError("paymentTransactionId is required to enforce refund limits.");
    }

    const [payment] = await tx
      .select()
      .from(paymentTransactions)
      .where(
        and(
          eq(paymentTransactions.id, data.paymentTransactionId),
          eq(paymentTransactions.organizationId, ctx.organizationId)
        )
      )
      .limit(1);

    if (!payment) {
      throw new NotFoundError("Original payment transaction not found.");
    }

    const existingRefunds = await tx
      .select()
      .from(refundRequests)
      .where(
        and(
          eq(refundRequests.organizationId, ctx.organizationId),
          eq(refundRequests.paymentTransactionId, payment.id)
        )
      );

    let alreadyRefunded = BigInt(0);
    for (const r of existingRefunds) {
      if (r.status !== "rejected" && r.status !== "cancelled" && r.status !== "failed") {
        alreadyRefunded += parseScaledDecimal(r.refundAmount, 2);
      }
    }

    const check = validateRefundLimit({
      originalPaidAmount: payment.amount,
      alreadyRefundedAmount: formatScaledDecimal(alreadyRefunded, 2),
      requestedRefundAmount: data.amount,
    });
    if (!check.allowed) {
      throw new ValidationError(check.error ?? "Refund exceeds payment limit.");
    }

    const refundNumber = await reserveFinanceSequence(tx, ctx.organizationId, "nextRefundSeq");
    const [row] = await tx
      .insert(refundRequests)
      .values({
        organizationId: ctx.organizationId,
        paymentTransactionId: payment.id,
        refundNumber,
        refundAmount: data.amount,
        reason: data.reason,
        status: data.autoApproveAndProcess ? "completed" : "requested",
        approvedBy: data.autoApproveAndProcess ? ctx.user.userId : null,
        idempotencyKey: `rfd_${refundNumber}_${crypto.randomUUID()}`,
      })
      .returning();

    if (data.autoApproveAndProcess) {
      const accounts = await ensureDefaultAccountsTx(tx, ctx.organizationId);
      const byCode = new Map(accounts.map((a) => [a.accountCode, a]));
      const refundAcc = byCode.get("4900");
      const bankOrClearing =
        data.refundMethod === "razorpay" ? byCode.get("1020") : byCode.get("1010");

      if (refundAcc && bankOrClearing) {
        await postBalancedJournalTx(tx, {
          organizationId: ctx.organizationId,
          actorUserId: ctx.user.userId,
          postingDate: new Date().toISOString().slice(0, 10),
          sourceModule: "refund",
          sourceRecordId: row.id,
          narration: `Refund ${refundNumber}: ${data.reason}`,
          idempotencyKey: `jrn_rfd_${row.id}`,
          lines: [
            {
              accountId: refundAcc.id,
              debitAmount: data.amount,
              creditAmount: "0.00",
              description: `Sales refund ${refundNumber}`,
            },
            {
              accountId: bankOrClearing.id,
              debitAmount: "0.00",
              creditAmount: data.amount,
              description: `Refund disbursement ${refundNumber}`,
            },
          ],
        });
      }
    }

    return row;
  });

  revalidatePath("/factory/accounts");
  revalidatePath("/factory/accounts/refunds");
  return created;
}

export async function performInternalBankTransfer(ctx: FactoryContext, input: unknown) {
  const parsed = internalBankTransferSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid bank transfer.");
  }
  const data = parsed.data;
  if (data.fromAccountId === data.toAccountId) {
    throw new ValidationError("Source and destination accounts must be different.");
  }

  const db = getDb();
  const entry = await db.transaction(async (tx) => {
    return postBalancedJournalTx(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.user.userId,
      postingDate: data.transferDate,
      sourceModule: "internal_transfer",
      sourceRecordId: data.referenceNumber,
      narration: `Internal transfer: ${data.description}`,
      idempotencyKey: `xfr_${data.fromAccountId}_${data.toAccountId}_${data.transferDate}_${crypto.randomUUID()}`,
      lines: [
        {
          accountId: data.toAccountId,
          debitAmount: data.amount,
          creditAmount: "0.00",
          description: `Transfer in (${data.referenceNumber ?? "internal"})`,
        },
        {
          accountId: data.fromAccountId,
          debitAmount: "0.00",
          creditAmount: data.amount,
          description: `Transfer out (${data.referenceNumber ?? "internal"})`,
        },
      ],
    });
  });

  revalidatePath("/factory/accounts");
  revalidatePath("/factory/accounts/chart-of-accounts");
  revalidatePath("/factory/accounts/journals");
  return entry;
}

export async function listReceivablesAndPayables(ctx: FactoryContext) {
  const db = getDb();
  const [receivables, payables, reconciliations] = await Promise.all([
    db
      .select()
      .from(customerReceivables)
      .where(eq(customerReceivables.organizationId, ctx.organizationId))
      .orderBy(desc(customerReceivables.createdAt))
      .limit(100),
    db
      .select()
      .from(supplierPayables)
      .where(eq(supplierPayables.organizationId, ctx.organizationId))
      .orderBy(desc(supplierPayables.createdAt))
      .limit(100),
    db
      .select()
      .from(bankReconciliations)
      .where(eq(bankReconciliations.organizationId, ctx.organizationId))
      .orderBy(desc(bankReconciliations.createdAt))
      .limit(50),
  ]);
  return { receivables, payables, reconciliations };
}

export async function settleSupplierPayable(ctx: FactoryContext, input: unknown) {
  const parsed = recordPayablePaymentSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid payable payment.");
  }
  const data = parsed.data;
  const db = getDb();

  return db.transaction(async (tx) => {
    const [payable] = await tx
      .select()
      .from(supplierPayables)
      .where(
        and(
          eq(supplierPayables.id, data.payableId),
          eq(supplierPayables.organizationId, ctx.organizationId)
        )
      )
      .limit(1);

    if (!payable) {
      throw new NotFoundError("Supplier payable not found.");
    }

    const paidNow = parseScaledDecimal(data.paidAmount, 2);
    const outstanding = parseScaledDecimal(payable.outstandingAmount, 2);
    if (paidNow <= BigInt(0) || paidNow > outstanding) {
      throw new ValidationError(
        "Payment amount must be positive and not exceed outstanding balance."
      );
    }

    const nextPaid = formatScaledDecimal(parseScaledDecimal(payable.paidAmount, 2) + paidNow, 2);
    const nextOutstanding = formatScaledDecimal(outstanding - paidNow, 2);
    const [updated] = await tx
      .update(supplierPayables)
      .set({
        paidAmount: nextPaid,
        outstandingAmount: nextOutstanding,
        status: outstanding - paidNow === BigInt(0) ? "settled" : "partially_paid",
      })
      .where(eq(supplierPayables.id, payable.id))
      .returning();

    const accounts = await ensureDefaultAccountsTx(tx, ctx.organizationId);
    const apAcc = accounts.find((a) => a.accountCode === "2000");
    if (apAcc) {
      await postBalancedJournalTx(tx, {
        organizationId: ctx.organizationId,
        actorUserId: ctx.user.userId,
        postingDate: data.paymentDate,
        sourceModule: "supplier_payable",
        sourceRecordId: payable.id,
        narration: `Supplier payment for ${payable.billReference}`,
        idempotencyKey: `jrn_ap_${payable.id}_${Date.now()}`,
        lines: [
          {
            accountId: apAcc.id,
            debitAmount: data.paidAmount,
            creditAmount: "0.00",
            description: `Payable ${payable.billReference}`,
          },
          {
            accountId: data.paymentAccountId,
            debitAmount: "0.00",
            creditAmount: data.paidAmount,
            description: `Paid via ${data.referenceNumber ?? "bank"}`,
          },
        ],
      });
    }

    return updated;
  });
}

export async function collectCustomerReceivable(ctx: FactoryContext, input: unknown) {
  const parsed = recordReceivableReceiptSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid receivable receipt.");
  }
  const data = parsed.data;
  const db = getDb();

  return db.transaction(async (tx) => {
    const [rec] = await tx
      .select()
      .from(customerReceivables)
      .where(
        and(
          eq(customerReceivables.id, data.receivableId),
          eq(customerReceivables.organizationId, ctx.organizationId)
        )
      )
      .limit(1);

    if (!rec) {
      throw new NotFoundError("Customer receivable not found.");
    }

    const receivedNow = parseScaledDecimal(data.receivedAmount, 2);
    const outstanding = parseScaledDecimal(rec.outstandingAmount, 2);
    if (receivedNow <= BigInt(0) || receivedNow > outstanding) {
      throw new ValidationError(
        "Receipt amount must be positive and not exceed outstanding balance."
      );
    }

    const nextReceived = formatScaledDecimal(
      parseScaledDecimal(rec.receivedAmount, 2) + receivedNow,
      2
    );
    const nextOutstanding = formatScaledDecimal(outstanding - receivedNow, 2);
    const [updated] = await tx
      .update(customerReceivables)
      .set({
        receivedAmount: nextReceived,
        outstandingAmount: nextOutstanding,
        status: outstanding - receivedNow === BigInt(0) ? "settled" : "partially_paid",
      })
      .where(eq(customerReceivables.id, rec.id))
      .returning();

    const accounts = await ensureDefaultAccountsTx(tx, ctx.organizationId);
    const arAcc = accounts.find((a) => a.accountCode === "1100");
    if (arAcc) {
      await postBalancedJournalTx(tx, {
        organizationId: ctx.organizationId,
        actorUserId: ctx.user.userId,
        postingDate: data.receiptDate,
        sourceModule: "customer_receivable",
        sourceRecordId: rec.id,
        narration: `Customer receipt ${data.referenceNumber ?? rec.id}`,
        idempotencyKey: `jrn_ar_${rec.id}_${Date.now()}`,
        lines: [
          {
            accountId: data.depositAccountId,
            debitAmount: data.receivedAmount,
            creditAmount: "0.00",
            description: `Deposit ${data.referenceNumber ?? ""}`,
          },
          {
            accountId: arAcc.id,
            debitAmount: "0.00",
            creditAmount: data.receivedAmount,
            description: `Clear customer receivable`,
          },
        ],
      });
    }

    return updated;
  });
}

export async function exportFinanceLedgerCsv(ctx: FactoryContext): Promise<string> {
  const db = getDb();
  const entries = await db
    .select({
      entryNumber: journalEntries.entryNumber,
      postingDate: journalEntries.postingDate,
      sourceModule: journalEntries.sourceModule,
      narration: journalEntries.narration,
      totalDebit: journalEntries.totalDebit,
      totalCredit: journalEntries.totalCredit,
      status: journalEntries.status,
    })
    .from(journalEntries)
    .where(eq(journalEntries.organizationId, ctx.organizationId))
    .orderBy(asc(journalEntries.postingDate), asc(journalEntries.entryNumber));

  const header = [
    "Entry Number",
    "Posting Date",
    "Source Module",
    "Narration",
    "Total Debit",
    "Total Credit",
    "Status",
  ]
    .map(sanitizeCsvCell)
    .join(",");

  const rows = entries.map((e) =>
    [
      e.entryNumber,
      e.postingDate,
      e.sourceModule,
      e.narration,
      e.totalDebit,
      e.totalCredit,
      e.status,
    ]
      .map(sanitizeCsvCell)
      .join(",")
  );

  return [header, ...rows].join("\n");
}

export async function listFinancialAuditLogs(ctx: FactoryContext) {
  const db = getDb();
  return db
    .select()
    .from(financialAuditEvents)
    .where(eq(financialAuditEvents.organizationId, ctx.organizationId))
    .orderBy(desc(financialAuditEvents.createdAt))
    .limit(100);
}

export async function getExtendedFinanceReports(ctx: FactoryContext) {
  const db = getDb();
  const orgId = ctx.organizationId;

  const [accounts, invs, crNotes, exps, stlRows, payRows] = await Promise.all([
    listFinancialAccounts(ctx),
    db.select().from(invoices).where(eq(invoices.organizationId, orgId)),
    db.select().from(creditNotes).where(eq(creditNotes.organizationId, orgId)),
    db.select().from(expenseRecords).where(eq(expenseRecords.organizationId, orgId)),
    db
      .select()
      .from(manufacturerSettlements)
      .where(eq(manufacturerSettlements.organizationId, orgId)),
    db.select().from(paymentTransactions).where(eq(paymentTransactions.organizationId, orgId)),
  ]);

  let totalAssets = BigInt(0);
  let totalLiabilities = BigInt(0);
  let totalEquity = BigInt(0);
  let totalTrialDebits = BigInt(0);
  let totalTrialCredits = BigInt(0);

  const trialBalance = accounts.map((acc) => {
    const bal = parseScaledDecimal(acc.currentBalance, 2);
    const debitNormal = isDebitNormalCategory(acc.category);
    const debitSide = debitNormal
      ? bal >= BigInt(0)
        ? bal
        : BigInt(0)
      : bal < BigInt(0)
        ? -bal
        : BigInt(0);
    const creditSide = !debitNormal
      ? bal >= BigInt(0)
        ? bal
        : BigInt(0)
      : bal < BigInt(0)
        ? -bal
        : BigInt(0);

    totalTrialDebits += debitSide;
    totalTrialCredits += creditSide;

    if (acc.category === "asset") totalAssets += bal;
    if (acc.category === "liability") totalLiabilities += bal;
    if (acc.category === "equity") totalEquity += bal;

    return {
      accountCode: acc.accountCode,
      name: acc.name,
      category: acc.category,
      debitBalance: formatScaledDecimal(debitSide, 2),
      creditBalance: formatScaledDecimal(creditSide, 2),
    };
  });

  let taxableOutward = BigInt(0);
  let cgstTotal = BigInt(0);
  let sgstTotal = BigInt(0);
  let igstTotal = BigInt(0);
  for (const inv of invs) {
    taxableOutward += parseScaledDecimal(inv.taxableValue, 2);
    cgstTotal += parseScaledDecimal(inv.cgstAmount, 2);
    sgstTotal += parseScaledDecimal(inv.sgstAmount, 2);
    igstTotal += parseScaledDecimal(inv.igstAmount, 2);
  }

  let creditNoteTotal = BigInt(0);
  for (const cn of crNotes) {
    creditNoteTotal += parseScaledDecimal(cn.amount, 2);
  }

  let shippingExpenseTotal = BigInt(0);
  let manufacturingExpenseTotal = BigInt(0);
  for (const ex of exps) {
    const amt = parseScaledDecimal(ex.amount, 2);
    if (ex.category === "transportation") shippingExpenseTotal += amt;
    if (
      ex.category === "raw_materials" ||
      ex.category === "machine_maintenance" ||
      ex.category === "packaging"
    ) {
      manufacturingExpenseTotal += amt;
    }
  }

  return {
    trialBalance,
    trialTotals: {
      totalDebits: formatScaledDecimal(totalTrialDebits, 2),
      totalCredits: formatScaledDecimal(totalTrialCredits, 2),
    },
    balanceSheet: {
      totalAssets: formatScaledDecimal(totalAssets, 2),
      totalLiabilities: formatScaledDecimal(totalLiabilities, 2),
      totalEquity: formatScaledDecimal(totalEquity, 2),
    },
    gstSummary: {
      invoiceCount: invs.length,
      taxableOutward: formatScaledDecimal(taxableOutward, 2),
      cgstTotal: formatScaledDecimal(cgstTotal, 2),
      sgstTotal: formatScaledDecimal(sgstTotal, 2),
      igstTotal: formatScaledDecimal(igstTotal, 2),
      creditNoteCount: crNotes.length,
      creditNoteTotal: formatScaledDecimal(creditNoteTotal, 2),
    },
    costSummary: {
      shippingExpenseTotal: formatScaledDecimal(shippingExpenseTotal, 2),
      manufacturingExpenseTotal: formatScaledDecimal(manufacturingExpenseTotal, 2),
    },
    settlementCount: stlRows.length,
    paymentCount: payRows.length,
  };
}
