# Packntry CRM & Customer Master Architecture (Phase 09)

## Domain Boundary

- All CRM and Customer Master tables live in the `manufacturing` schema (`drizzle/0007_elite_magneto.sql`).
- Customer profiles (`manufacturing.customers`) are strictly isolated from `platform.users` and `saas` / Mera Vyapar customer records.
- No sales orders, invoices, or receivables ledgers are created in Phase 09; financial exposure is explicitly reported as unavailable until later financial phases.

## Key Services & Security

- `src/modules/manufacturing/crm-service.ts`: Concurrency-safe `CUST-00001` / `LEAD-00001` generation via `SELECT ... FOR UPDATE`, duplicate detection on mobile/email/GSTIN, idempotent enquiry-to-lead conversion (`uq_manufacturing_crm_leads_source_enquiry`), transactional lead-to-customer conversion, independent credit approval (requester cannot self-approve), and formula-injection-safe CSV export.
- `src/modules/manufacturing/crm-math.ts`: GSTIN format + mod-36 checksum validation, Indian PIN validation, dynamic follow-up overdue calculation, and exact `BigInt` customer pricing precedence.
