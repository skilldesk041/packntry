# Packntry Modular Monolith — `src/modules/`

Business modules will be organized here in future phases with strict domain isolation:

- `src/modules/platform/` — Identity, RBAC, audit logging, CMS, platform settings (Phases 02–06)
- `src/modules/manufacturing/` — Raw materials, BOM, production, quality control, inventory (Phases 07–13)
- `src/modules/commerce/` — Products, customers, CRM, sales, orders, dispatch, accounting (Phases 08–15, 17)
- `src/modules/saas/` — Software products (Mera Vyapar), plans, subscriptions, entitlements, billing (Phase 16)

**Dependency Rules:**

1. Modules must never import React components or UI code.
2. `manufacturing`/`commerce` and `saas` must remain operationally isolated and must not cross-import each other's business entities.
3. Cross-cutting capabilities belong in `platform/` or `src/server/` and must preserve tenant and authorization boundaries.
