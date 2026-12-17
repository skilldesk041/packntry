# Database Architecture

## Overview

Packntry uses **PostgreSQL** with **Drizzle ORM** (`drizzle-orm/node-postgres`) and **Drizzle Kit** for version-controlled SQL migrations.

## Logical Schema Separation

One primary Packntry PostgreSQL database (`packntry_dev` / `packntry_test`) is organized into four schemas:

- `platform` — Identities (`users`), workspaces (`organizations`), memberships (`organization_memberships`), and future RBAC/sessions/CMS.
- `manufacturing` — Reserved for future manufacturing & commerce modules (Phases 08–15).
- `saas` — Reserved for Packntry SaaS product catalogue, plans, subscriptions, billing, and entitlements (Phase 16).
- `audit` — Reserved for security and administrative audit logs (Phase 03+).

> **Mera Vyapar ERP Isolation:** The actual Mera Vyapar operational ERP database is completely independent from the Packntry database. No cross-database foreign keys or shared operational tables are permitted.

## Implemented Phase 02 Entity-Relationship Diagram

```mermaid
erDiagram
    platform_users {
        uuid id PK
        text email
        text email_normalized UK
        text display_name
        text status
        timestamptz created_at
        timestamptz updated_at
    }

    platform_organizations {
        uuid id PK
        text name
        text slug UK
        text organization_type
        text status
        timestamptz created_at
        timestamptz updated_at
    }

    platform_organization_memberships {
        uuid id PK
        uuid organization_id FK
        uuid user_id FK
        text status
        timestamptz created_at
        timestamptz updated_at
    }

    platform_users ||--o{ platform_organization_memberships : "has"
    platform_organizations ||--o{ platform_organization_memberships : "contains"
```

> **Future Tables (Not Implemented in Phase 02):** `roles`, `permissions`, `sessions`, `audit_events`, `products`, `inventory_ledgers`, `accounting_entries`, and `saas_subscriptions` belong to Phases 03–16.

## Naming, Types & Integrity Conventions

- **Identifiers:** `snake_case` in PostgreSQL, `camelCase` in TypeScript.
- **Keys:** `uuid` primary keys (`id`), `<entity>_id` foreign keys with `ON DELETE RESTRICT ON UPDATE CASCADE` by default.
- **Timestamps:** `timestamptz` (`created_at`, `updated_at`) stored in UTC, with a PostgreSQL `BEFORE UPDATE` trigger (`platform.set_updated_at()`) ensuring `updated_at` updates reliably.
- **Monetary & Inventory Precision (Future Phases):** Exact `numeric` or integer minor units for money; exact `numeric` for fractional inventory quantities. Never use floating-point types.

## Connection Pooling & Transactions

- Centralized lazy pool in `src/server/db/pool.ts` (`DB_POOL_MAX=5`, bounded timeouts, hot-reload-safe via `globalThis`).
- Atomic transactions via `withTransaction()` in `src/server/db/transaction.ts` supporting `read committed`, `repeatable read`, and `serializable` isolation levels.

## Indexing Strategy

- `uq_platform_users_email_normalized` (unique lookup & duplicate prevention)
- `uq_platform_organizations_slug` (unique slug lookup)
- `uq_platform_org_memberships_org_user` (unique membership & `organization_id` prefix lookup)
- `idx_platform_org_memberships_user_id` (user-to-organizations lookup)

## Tenant Isolation & Future RLS Strategy

- Schema namespaces organize domains; they do not replace authorization.
- In Phase 03+, every tenant-owned table will carry an explicit `organization_id` boundary, server-verified session context, and Row-Level Security (RLS) enforced against the non-superuser `packntry_app` runtime role with transaction-scoped tenant context (`SET LOCAL`).
