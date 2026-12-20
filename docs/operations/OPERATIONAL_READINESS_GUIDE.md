# PacknTry Operational Readiness & Onboarding Guide (Phase 17)

## 1. Setup Centers

- **Super Admin Business Setup Center**: `/su/setup-center` — tracks verified database readiness across factory profile, departments, employees, units, products, inventory, warehouses, GST tax rules, and integrations.
- **Factory Setup Hub**: `/factory/setup` — operational readiness checklist with direct links to incomplete modules.

## 2. Employee Attendance & Shifts

- Route: `/factory/attendance`
- Supports shift assignment (`employee_shift_assignments`) and daily attendance/overtime recording (`employee_attendance_records`) with supervisor approval.

## 3. Excel / CSV Bulk Import Center

- Route: `/factory/imports`
- Supports 11 import types (`products`, `categories`, `raw_materials`, `suppliers`, `customers`, `employees`, `warehouses`, `storage_locations`, `opening_inventory`, `boms`, `opening_finance`).
- Downloadable templates via `/api/factory/onboarding/imports?template=<type>`.
- Rejects spreadsheet formula injection (`=`, `+`, `-`, `@`), validates required columns, detects duplicates, and enforces `(organization_id, idempotency_key)` uniqueness.

## 4. Opening Inventory & Financial Balances

- Route: `/factory/opening-balances`
- Opening stock posts through `inventory_movements` (`opening_stock`) and `inventory_balances`.
- Opening financial balances post through `journal_entries` (balanced double-entry) and prevent duplicate batch posting via `opening_balance_batches`.

## 5. Staff Training & First Business Day Procedure

- Route: `/factory/training`
- Role-specific onboarding checklist (dismissible/reopenable) and first-day SOP without affecting production data.
