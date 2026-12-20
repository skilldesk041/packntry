# Inventory & Stock Management Architecture (Phase 11)

## Overview

Phase 11 establishes the centralized, transaction-safe Inventory & Stock Management engine inside the `manufacturing` PostgreSQL schema (`src/server/db/schema/manufacturing/inventory.ts`), serving as the single source of truth for raw materials, finished goods, packaging materials, consumables, and semi-finished goods.

## Stock States (Mutually Exclusive Buckets)

- **Available**: Sellable/usable stock ready for reservation, production issue, or transfer.
- **Reserved**: Stock held for a specific sales order or manufacturing order (`stock_reservations`).
- **Committed**: Stock allocated and locked for immediate dispatch/issue.
- **Quarantined**: Stock under quality inspection or returned awaiting clearance (not sellable).
- **Damaged**: Defective/damaged stock awaiting repair or authorized write-off (not sellable).
- **In-Transit**: Stock dispatched from a source warehouse (`transfer_outward`) and not yet confirmed at the destination warehouse (`transfer_inward`).

`Physical On-Hand = Available + Reserved + Committed + Quarantined + Damaged` (excludes `In-Transit`).

## Costing Method

- **Default Method**: **Moving Weighted-Average Cost** (`moving_weighted_average`) implemented via `BigInt` scaled decimal arithmetic in `src/modules/manufacturing/inventory-math.ts`.
- Historical ledger costs are immutable; purchase price changes only update future moving-average unit cost on inward receipts.

## Concurrency & Ledger Immutability

- Every stock balance mutation acquires `SELECT ... FOR UPDATE` on `manufacturing.inventory_balances`.
- `inventory_movements` is strictly append-only; corrections occur via `reverseMovement` (`movement_type = 'reversal'`) referencing `reversed_movement_id`.
- `idempotency_key` unique index per `organization_id` prevents duplicate GRN postings, duplicate transfer dispatches/receipts, and duplicate write-offs.
