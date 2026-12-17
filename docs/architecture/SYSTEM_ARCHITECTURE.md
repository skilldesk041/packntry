# System Architecture

## Architectural Style

Packntry uses a **Modular Monolith** built on Next.js App Router, React, TypeScript (strict mode), Tailwind CSS, and PostgreSQL (to be connected in Phase 02).

## Layering & Directory Boundaries

- `src/app/` — App Router pages, layouts, route boundaries, and Route Handlers (`/api/*`).
- `src/components/` — Reusable UI components (`ui/`, `layout/`, `shared/`). Never contains business logic or direct DB queries.
- `src/modules/` — Domain-isolated business modules (`platform/`, `manufacturing/`, `commerce/`, `saas/`) to be populated in Phases 02–17.
- `src/server/` — Server-only infrastructure (logging, error classification/serialization, future DB/auth helpers).
- `src/config/` — Centralized public (`app.ts`, `portals.ts`) and server-only (`env.ts`) configuration.
- `src/styles/` — Semantic design tokens (`tokens.css`).

## Portal Routing Boundaries

1. `/` — Public Corporate Website (Foundation active)
2. `/customer` — Customer Portal (Unavailable until Phases 02–03 & 17)
3. `/factory` — Factory & Owner Portal (Unavailable until Phases 02–03 & 07+)
4. `/saas` — SaaS Management Portal (Unavailable until Phases 02–03 & 16)
5. `/su` — Super Admin Portal (Unavailable until Phases 02–03 & 06)
