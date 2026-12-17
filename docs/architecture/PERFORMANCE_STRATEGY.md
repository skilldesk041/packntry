# Performance and Caching Strategy

## Frontend Performance

- Prefer React Server Components by default; mark components `"use client"` only when interactivity is required.
- Load `Manrope` and `Inter` via `next/font/google` with `display: "swap"`.
- Avoid unnecessary global client state, third-party scripts, and heavy client bundles.

## API & Database Efficiency (Phases 02+)

- Prevent N+1 queries; select only required columns.
- Use server-side pagination for list endpoints and debounce search inputs.
- Deduplicate identical requests and use targeted cache invalidation after mutations.
- **Safety Rule:** Never cache financial, inventory, permission-sensitive, or tenant-specific data globally. Cache keys must include authorization and tenant/workspace boundaries.
- Do not introduce Redis or paid caching services without an established requirement.

## Phase 02 Instrumentation & Baseline

- Lightweight in-memory query metrics in `src/server/db/pool.ts` (`totalQueries`, `failedQueries`, `slowQueries`, pool counts) without writing per-query DB audit rows or logging raw PII/credentials.
- Live database query counts & latency: `BLOCKED` (PostgreSQL not installed on local workstation).
