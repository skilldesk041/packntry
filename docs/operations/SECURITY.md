# Security Operations & Roadmap

## Phase 01 Controls Implemented

- Server-only isolation (`server-only`) for environment parsing, logging, and error classification.
- Security headers in `next.config.ts` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy` frame-ancestors, `poweredByHeader: false`).
- Automatic redaction of sensitive keys in `src/server/logger.ts`.
- Production-safe error responses without stack traces.
- Unimplemented private portals (`/customer`, `/factory`, `/saas`, `/su`) return explicit unavailable boundaries with `noindex, nofollow`.

## Planned Security Controls (Phase 03+)

- Password hashing, session management, account recovery, and MFA.
- Role-based access control (RBAC) and permission-based Factory Portal modules.
- Strict tenant isolation between Manufacturing ERP and Mera Vyapar SaaS workspaces.
- CSRF protection, rate limiting, and immutable audit logging.
- HTTPS enforcement and production secret management.
