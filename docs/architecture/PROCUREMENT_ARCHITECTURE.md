# Procurement Architecture (Phase 10)

## Overview

Phase 10 establishes the authoritative **Purchase & Supplier Management** domain inside the `manufacturing` PostgreSQL schema (`src/server/db/schema/manufacturing/purchase.ts`), strictly isolated from `saas` and Mera Vyapar operational data.

## Core Entities

1. **Supplier Master**: `suppliers`, `supplier_contacts`, `supplier_addresses`, `supplier_materials`, `supplier_pricing_agreements`
2. **Requisition & Sourcing**: `purchase_requisitions`, `purchase_requisition_lines`, `purchase_rfqs`, `purchase_rfq_suppliers`, `supplier_quotations`, `supplier_quotation_lines`
3. **Purchase Orders**: `purchase_orders`, `purchase_order_lines`, `purchase_order_revisions`
4. **Receiving & Returns**: `goods_receipts`, `goods_receipt_lines`, `purchase_returns`, `purchase_return_lines`
5. **Billing & Three-Way Matching**: `supplier_invoices`, `supplier_invoice_lines`, `invoice_receipt_allocations`, `procurement_discrepancies`

## Sequence & Concurrency Guarantees

- `manufacturing.factory_profiles` stores organization-scoped sequence counters (`next_supplier_seq`, `next_requisition_seq`, `next_rfq_seq`, `next_po_seq`, `next_grn_seq`, `next_return_seq`) locked via `SELECT ... FOR UPDATE` inside database transactions.
- PO numbers follow Indian fiscal year format `PO-YYYY-YY-000001`.
- Goods receipts lock target `purchase_order_lines` with `FOR UPDATE` to prevent concurrent over-receipts.

## Financial Precision

- All line subtotals, discounts, GST taxes, freight charges, normalized quotation unit costs, and three-way match variances are computed server-side using `BigInt` scaled decimal arithmetic in `src/modules/manufacturing/purchase-math.ts`.
