import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import type { Pool } from "pg";
import { getServerEnv, requireTestDatabaseUrl } from "@/config/env";
import { createDrizzleClient, type PackntryDatabase } from "@/server/db/client";
import { createManagedPool } from "@/server/db/pool";
import {
  bankReconciliations,
  codRemittances,
  commissionRecords,
  commissionRules,
  creditNotes,
  customerReceivables,
  debitNotes,
  expenseRecords,
  financialAccounts,
  financialAuditEvents,
  financialPeriods,
  gatewaySettlements,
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
} from "@/server/db/schema";

const hasTestDb = Boolean(getServerEnv().TEST_DATABASE_URL?.trim());
let pool: Pool | undefined;
let db: PackntryDatabase;

describe.skipIf(!hasTestDb)(
  "Phase 15 — Accounts, Finance, GST & Settlements DB Integration",
  () => {
    beforeAll(async () => {
      const testUrl = requireTestDatabaseUrl();
      pool = createManagedPool(testUrl);
      db = createDrizzleClient(pool);
      await pool.query("SELECT 1");
    });

    afterAll(async () => {
      if (pool) await pool.end();
    });

    it("verifies all 22 finance tables are queryable and organization-scoped", async () => {
      const sentinelOrgId = "00000000-0000-4000-8000-000000000099";
      const checks = await Promise.all([
        db
          .select()
          .from(financialAccounts)
          .where(eq(financialAccounts.organizationId, sentinelOrgId)),
        db
          .select()
          .from(financialPeriods)
          .where(eq(financialPeriods.organizationId, sentinelOrgId)),
        db.select().from(journalEntries).where(eq(journalEntries.organizationId, sentinelOrgId)),
        db
          .select()
          .from(journalEntryLines)
          .where(eq(journalEntryLines.organizationId, sentinelOrgId)),
        db
          .select()
          .from(taxConfigurations)
          .where(eq(taxConfigurations.organizationId, sentinelOrgId)),
        db.select().from(invoices).where(eq(invoices.organizationId, sentinelOrgId)),
        db.select().from(invoiceLines).where(eq(invoiceLines.organizationId, sentinelOrgId)),
        db.select().from(creditNotes).where(eq(creditNotes.organizationId, sentinelOrgId)),
        db.select().from(debitNotes).where(eq(debitNotes.organizationId, sentinelOrgId)),
        db
          .select()
          .from(paymentTransactions)
          .where(eq(paymentTransactions.organizationId, sentinelOrgId)),
        db
          .select()
          .from(gatewaySettlements)
          .where(eq(gatewaySettlements.organizationId, sentinelOrgId)),
        db.select().from(codRemittances).where(eq(codRemittances.organizationId, sentinelOrgId)),
        db.select().from(commissionRules).where(eq(commissionRules.organizationId, sentinelOrgId)),
        db
          .select()
          .from(commissionRecords)
          .where(eq(commissionRecords.organizationId, sentinelOrgId)),
        db
          .select()
          .from(manufacturerSettlements)
          .where(eq(manufacturerSettlements.organizationId, sentinelOrgId)),
        db.select().from(settlementLines).where(eq(settlementLines.organizationId, sentinelOrgId)),
        db
          .select()
          .from(supplierPayables)
          .where(eq(supplierPayables.organizationId, sentinelOrgId)),
        db
          .select()
          .from(customerReceivables)
          .where(eq(customerReceivables.organizationId, sentinelOrgId)),
        db.select().from(expenseRecords).where(eq(expenseRecords.organizationId, sentinelOrgId)),
        db.select().from(refundRequests).where(eq(refundRequests.organizationId, sentinelOrgId)),
        db
          .select()
          .from(bankReconciliations)
          .where(eq(bankReconciliations.organizationId, sentinelOrgId)),
        db
          .select()
          .from(financialAuditEvents)
          .where(eq(financialAuditEvents.organizationId, sentinelOrgId)),
      ]);

      expect(checks).toHaveLength(22);
      for (const rows of checks) {
        expect(rows).toEqual([]);
      }
    });

    it("enforces chk_manufacturing_journal_balanced check constraint on journal_entries", async () => {
      await expect(
        db.execute(
          `INSERT INTO manufacturing.journal_entries (organization_id, entry_number, posting_date, narration, total_debit, total_credit, idempotency_key)
         VALUES ('00000000-0000-4000-8000-000000000099', 'JRN-BAD', '2026-12-20', 'bad', 100.00, 99.00, 'bad-key')`
        )
      ).rejects.toThrow();

      const rows = await db
        .select()
        .from(journalEntries)
        .where(and(eq(journalEntries.entryNumber, "JRN-BAD")));
      expect(rows).toHaveLength(0);
    });
  }
);
