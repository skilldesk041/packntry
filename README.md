# Packntry

**Packntry** is a modular monolith platform supporting two isolated business domains:

1. **Manufacturing & Commerce:** Disposable paper products manufacturing, inventory, quality control, dispatch, B2B/B2C sales, and accounting.
2. **SaaS Business:** Independent software products beginning with **Mera Vyapar** (business billing and ERP SaaS).

> **Authoritative Reference:** [PACKNTRY_MASTER_BLUEPRINT.md](./PACKNTRY_MASTER_BLUEPRINT.md)

## Current Status

- **Active Phase:** Phase 01 — Project Foundation
- **Stack:** Next.js 16.5.2 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, Zod, Vitest, Prettier, ESLint.
- **Database & Auth:** Not yet configured (scheduled for Phases 02 and 03).

## Approved Portals

| Portal                   | Route       | Phase 01 Status                         |
| ------------------------ | ----------- | --------------------------------------- |
| Public Corporate Website | `/`         | Foundation shell active                 |
| Customer Portal          | `/customer` | Unavailable (pending Phase 02–03 & 17)  |
| Factory and Owner Portal | `/factory`  | Unavailable (pending Phase 02–03 & 07+) |
| SaaS Management Portal   | `/saas`     | Unavailable (pending Phase 02–03 & 16)  |
| Super Admin Portal       | `/su`       | Unavailable (pending Phase 02–03 & 06)  |

## Quick Start

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Verification Commands

```bash
npm run format:check
npm run lint
npm run typecheck
npm run test
npm run build
```

## Documentation Index

- [Local Development Guide](./docs/operations/LOCAL_DEVELOPMENT.md)
- [System Architecture](./docs/architecture/SYSTEM_ARCHITECTURE.md)
- [Business Domains](./docs/architecture/BUSINESS_DOMAINS.md)
- [Technical Decisions](./docs/planning/TECHNICAL_DECISIONS.md)
- [Phase Roadmap](./docs/planning/PHASE_ROADMAP.md)
- [Current Project State](./docs/ai-context/CURRENT_PROJECT_STATE.md)
