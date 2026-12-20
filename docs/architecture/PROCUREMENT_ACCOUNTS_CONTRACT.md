# Procurement -> Accounts Payable Integration Contract (Phase 10 -> Phase 15)

## Boundary Rule

Phase 10 registers supplier invoices (`manufacturing.supplier_invoices` and `supplier_invoice_lines`) and performs automated **Three-Way Matching** (PO vs GRN vs Invoice), but **does not** post Accounts Payable ledger entries or execute supplier payments.

## Integration Handoff

- Every `supplier_invoices` record stores:
  - `match_status`: `'matched' | 'quantity_mismatch' | 'price_mismatch' | 'tax_mismatch' | 'over_billed'`
  - `status`: `'matched'` or `'discrepancy_hold'`
  - `ap_posting_status`: initialized to `'pending_phase_15_accounts'`
- `invoice_receipt_allocations` links supplier invoices to specific `goods_receipts`.
- Any variance creates an open `manufacturing.procurement_discrepancies` record.
- In Phase 15, Accounts Payable will only post invoices where `match_status = 'matched'` (or explicitly waived/resolved) and `ap_posting_status = 'pending_phase_15_accounts'`, then transition `ap_posting_status` to `'posted'`.
