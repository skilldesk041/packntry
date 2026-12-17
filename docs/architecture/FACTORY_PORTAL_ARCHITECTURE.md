# Factory Portal Architecture

## Scope & Isolation

- Unified permission-based portal under `/factory/*` (single factory `packntry_internal` organization; no multi-manufacturer marketplace).
- Strictly isolated from Mera Vyapar SaaS operational data and Super Admin platform administration.

## Implemented Routes (10 Routes)

- `/factory` (Overview), `/factory/employees`, `/factory/employees/[id]`, `/factory/departments`, `/factory/roles`, `/factory/approvals`, `/factory/approvals/[id]`, `/factory/activity`, `/factory/settings`, `/factory/profile`.

## Context & Authorization

- `requireFactoryContext(permission?)` in `src/modules/manufacturing/factory-context.ts` verifies:
  1. Active verified user session (`requireActiveUser()`)
  2. Active `packntry_internal` organization membership
  3. Active `factory_employees` status
  4. Effective organization-scoped permission via `membership_roles`
