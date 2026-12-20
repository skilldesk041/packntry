# Procurement -> Inventory Integration Contract (Phase 10 -> Phase 11)

## Boundary Rule

Phase 10 records inward deliveries via `manufacturing.goods_receipts` and `manufacturing.goods_receipt_lines`, but **does not** maintain warehouse stock balances or stock ledger movements.

## Integration Handoff

- Every GRN stores `inventory_posting_status` initialized to `'pending_phase_11_inventory'`.
- Each `goods_receipt_lines` row captures:
  - `product_id`, `variant_id`, `unit_id`, `conversion_to_base`
  - `received_quantity`, `accepted_quantity`, `rejected_quantity`, `returned_quantity`
  - `batch_number`
- In Phase 11, Inventory inward posting will:
  1. Consume `goods_receipt_lines` where `accepted_quantity > 0` and parent `inventory_posting_status = 'pending_phase_11_inventory'`.
  2. Convert `accepted_quantity * conversion_to_base` to base unit stock ledger entries.
  3. Update `inventory_posting_status` to `'posted'` inside the same transaction.
- Purchase returns (`purchase_returns` / `purchase_return_lines`) decrement `returned_quantity` eligibility on `goods_receipt_lines` and will emit outward return stock movements in Phase 11.
