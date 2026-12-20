# PacknTry Current Project State

- **Active Phase**: Phase 17 — Factory Setup, Business Onboarding & Operational Readiness (completed).
- **Database**: PostgreSQL (Neon) with 16 verified Drizzle migrations (`0000`–`0015`), including 5 Phase 17 operational readiness tables (`employee_shift_assignments`, `employee_attendance_records`, `bulk_import_batches`, `opening_balance_batches`, `staff_onboarding_progress`).
- **Operational Readiness Modules**:
  - Super Admin Business Setup Center (`/su/setup-center`)
  - Factory Setup & Operational Readiness (`/factory/setup`)
  - Attendance & Shift Management (`/factory/attendance`)
  - Excel / CSV Bulk Import Center (`/factory/imports` with 11 templates & formula-injection protection)
  - Opening Inventory & Financial Balances Migration (`/factory/opening-balances`)
  - Guided Staff Onboarding & Help Center (`/factory/training`)
- **Quality Gate**: Enforced via `npm run quality:check` and `.githooks/` (`pre-commit` and `pre-push`).
