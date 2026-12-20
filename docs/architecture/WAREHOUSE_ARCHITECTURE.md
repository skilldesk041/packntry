# PacknTry — Phase 13 Warehouse & Order Fulfillment Architecture

## 1. Overview & Domain Isolation

The PacknTry Warehouse Management System (WMS) & Order Fulfillment Engine (`Phase 13`) extends Phase 11 (`inventory_items`, `inventory_balances`, `inventory_movements`, `stock_reservations`, `warehouses`, `storage_locations`) while maintaining strict `organizationId` isolation across manufacturers and zero mixing with independent Mera Vyapar SaaS ERP records.

## 2. Hierarchical Storage Locations

Extends `storage_locations` with `parentLocationId`, `locationType` (`zone | aisle | rack | shelf | bin`), `barcode`, `storageCapacity`, `currentOccupancy`, `supportedCategoryIds`, `storageRestrictions`, and `pickingPriority`. Simplified structures (e.g., Warehouse -> Bin) are supported without requiring all intermediate levels.

## 3. Inventory Posting Boundaries

- **Inbound Receiving (`inbound_receipts`):** Reconciles Phase 10 Purchase GRNs and Phase 12 Finished Goods Receipts. When `alreadyPostedUpstream = true`, physical inventory is not incremented again; accepted units are routed directly to `putaway_tasks`.
- **Putaway (`putaway_tasks`):** Moves received stock between locations without changing total physical stock.
- **Allocation (`stock_allocations`):** Reuses Phase 11 `reserveStock` / `stock_reservations` without duplicating checkout reservations.
- **Picking (`picking_tasks`, `picking_task_lines`):** Uses `SELECT ... FOR UPDATE` row locking and SKU barcode verification; never deducts physical stock prematurely.
- **Packing (`fulfillment_packages`, `packaging_consumption`):** Consumes packaging materials idempotently via `postStockMovement`.
- **Final Verification (`fulfillment_inspections`):** Mandatory gate before `dispatch_ready`.
- **Dispatch Handover (`dispatch_handovers`):** Idempotent single authoritative `stock_outward` posting boundary before Phase 14 Shipping & Logistics.
- **Returns (`return_receipts`, `return_inspections`):** Quarantines returns until authorized inspection restocks only approved quantities.
