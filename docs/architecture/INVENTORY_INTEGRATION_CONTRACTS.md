# Inventory Integration Contracts (Phase 11 -> Phases 10, 12, 13, 14, 15)

## Phase 10 (Purchase & Supplier Management)

- `postGrnToInventory(ctx, { goodsReceiptId, warehouseId })` locks `goods_receipts` (`FOR UPDATE`), processes only `accepted_quantity > 0` (ignoring `rejected_quantity`), converts purchase units to base units, creates `inventory_batches`, updates moving weighted-average cost, inserts `purchase_receipt` ledger entries with idempotency key `grn:<id>:line:<lineId>`, and sets `goods_receipts.inventory_posting_status = 'posted'`.

## Phase 12 (Manufacturing & Production)

- `checkStockAvailability(organizationId, inventoryItemId)` checks raw-material availability.
- `reserveStock` / `releaseReservation` manage raw-material reservations for production orders.
- `postStockMovement` supports `stock_outward` (consumption), `stock_inward` (finished-goods output), and `recordDamageOrQuarantine` (`production_wastage`).

## Phase 13 (Sales & Orders) & Phase 14 (Warehouse & Dispatch)

- `checkStockAvailability` exposes sellable `availableQuantity` without exposing confidential `averageUnitCost` or supplier details.
- `reserveStock` / `releaseReservation` handle order reservations and cancellations.

## Phase 15 (Accounts & Finance)

- `getInventoryDashboardSummary` and `listInventoryItems` provide acquisition cost valuation (`averageUnitCost * physicalOnHand`) separately from `estimatedSellingPrice`.
- `damageWastageRecords` and `inventoryMovements` preserve historical `unitCost` and `movementValue` for GL/COGS reconciliation.
