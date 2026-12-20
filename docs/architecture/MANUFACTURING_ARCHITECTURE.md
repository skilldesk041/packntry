# PacknTry — Phase 12 Manufacturing & Production Architecture

## 1. Overview & Domain Isolation

The PacknTry Manufacturing & Production Management System (`Phase 12`) runs inside the modular monolith under the Manufacturing domain (`src/modules/manufacturing/`). Every table and query is strictly isolated by `organizationId`, ensuring multi-manufacturer data never leaks across organizations and never touches the independent Mera Vyapar SaaS ERP database.

## 2. Database Schema (`0010_clammy_flatman.sql`)

17 normalized PostgreSQL tables in `src/server/db/schema/manufacturing/production.ts`, plus 8 atomic document sequence counters on `factory_profiles`:

- **BOM Master:** `bills_of_materials`, `bom_components` (version-controlled, cycle-checked, immutable snapshots on MO creation)
- **Machinery & Shifts:** `production_machines`, `machine_maintenance_records`, `machine_downtime_logs`, `production_shifts`
- **Planning & Execution:** `production_plans`, `manufacturing_orders`, `manufacturing_order_materials`, `manufacturing_order_stages`, `production_batches`
- **Quality & Rework:** `quality_inspection_templates`, `quality_inspections`, `rework_records`
- **Wastage, Finished Goods & Costing:** `manufacturing_wastage`, `finished_goods_receipts`, `manufacturing_cost_records`

## 3. Inventory Integration & Transactional Safety

- **MO Approval & Reservation:** `approveAndReserveManufacturingOrder` calls `checkStockAvailability` and `reserveStock` from `inventory-service.ts` inside a PostgreSQL transaction (`db.transaction`).
- **MO Cancellation:** `cancelManufacturingOrder` calls `releaseReservation` for all active reservations tied to the MO.
- **Material Consumption & Wastage:** `reconcileOrderMaterials` enforces `issued === consumed + wasted + returned` and posts `production_issue` / `wastage` movements via `postStockMovement`.
- **Finished Goods Receipt:** `receiveFinishedGoods` enforces `idempotencyKey`, requires an `approved` or `conditionally_approved` QC inspection, creates a traceable `inventory_batches` record, posts `production_receipt` stock inward movement, and records actual unit production cost & variance in `manufacturing_cost_records`.

## 4. Downstream Phase Contracts (Phases 13–15)

- **Phase 13 (Sales & Orders):** `manufacturing_orders.sourceSalesOrderRef` & `production_plans.planningMode = 'make_to_order'` reserve the linkage for customer sales order triggers.
- **Phase 14 (Dispatch & Delivery):** `finished_goods_receipts` link directly to `inventory_batches` (`inventoryBatchId`) for batch-traceable order fulfillment.
- **Phase 15 (Accounting & GST):** `manufacturing_cost_records` capture material, labor, machine, electricity, overhead, wastage, and variance totals for WIP/COGS ledger posting.
