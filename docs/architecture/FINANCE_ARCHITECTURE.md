# PacknTry Finance, GST & Settlement Architecture (Phase 15)

## 1. Overview

Phase 15 implements a centralized, double-entry financial accounting, GST invoicing, payment reconciliation, COD remittance, platform commission, and manufacturer settlement engine under `manufacturing.*` in the PacknTry modular monolith.

## 2. Core Accounting Rules

- **Decimal-Safe Monetary Arithmetic**: All calculations in `src/modules/manufacturing/finance-math.ts` and `src/modules/manufacturing/finance-service.ts` use scaled `BigInt` integer math (`parseScaledDecimal`, `formatScaledDecimal`) to prevent IEEE-754 floating-point drift.
- **Balanced Double-Entry**: Every `journal_entries` record enforces `total_debit = total_credit` via both application validation (`validateBalancedJournalLines`) and PostgreSQL `CHECK (total_debit = total_credit)`.
- **Immutability**: Posted journals cannot be edited or deleted. Corrections use `reverseJournalEntry` to post an equal-and-opposite reversal entry.
- **Period Locking**: Posting into a `closed` `financial_periods` date range is rejected with `ConflictError`.
- **Idempotency**: Journal entries, invoices, payments, COD remittances, settlements, expenses, and refunds enforce `(organization_id, idempotency_key)` unique constraints.

## 3. GST & Seller-of-Record Model

- **GST Calculation**: Intra-state supplies (`sellerStateCode === buyerStateCode`) split tax equally into CGST + SGST; inter-state supplies compute IGST.
- **Seller of Record**:
  - `packntry_own`: Net order value is recognized as PacknTry revenue.
  - `third_party_manufacturer`: Only platform commission is recognized as PacknTry revenue (`4010`); full GMV is excluded from PacknTry revenue and routed to manufacturer settlement payables (`2010`).

## 4. Domain Isolation

- PacknTry accounting is strictly isolated by `organization_id`.
- Mera Vyapar (`https://vyapar.sbci.online/`) remains an independent external platform with zero shared financial tables, credentials, or accounting ledgers.
