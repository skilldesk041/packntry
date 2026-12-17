# API Conventions

- **Transport:** Next.js App Router Route Handlers under `src/app/api/`.
- **Validation:** Validate all request inputs on the server using centralized Zod schemas before invoking domain services.
- **Authorization:** Enforce server-side authentication and RBAC/tenant checks on all protected endpoints (implemented in Phase 03).
- **Error Responses:** Use `toSafeErrorResponse` from `src/server/errors.ts` so responses follow `{ error: { code, message } }` without leaking stack traces or secrets.
- **Health Endpoint:** `GET /api/health` executes `SELECT 1` via `checkDatabaseHealth()` when `DATABASE_URL` is configured, returning HTTP `200` (`status: "ok"`, `database: "reachable"` or `"not_configured"`) or HTTP `503` (`status: "degraded"`, `database: "unavailable"`) with `Cache-Control: no-store, max-age=0` and no exposed credentials or raw driver errors.
