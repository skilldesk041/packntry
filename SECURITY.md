# Security Policy

## Reporting Vulnerabilities

Do not open public issues for security vulnerabilities. Report security concerns directly to the Packntry project owner.

## Baseline Security Controls (Phase 01)

- **Server-Only Boundaries:** Sensitive configuration (`src/config/env.ts`), logging (`src/server/logger.ts`), and error serialization (`src/server/errors.ts`) use `import "server-only"`.
- **HTTP Security Headers:** Configured in `next.config.ts` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy` frame-ancestors, `poweredByHeader: false`).
- **Safe Error Handling:** Production responses never expose stack traces, credentials, or internal configuration errors.
- **Log Redaction:** Sensitive keys (`password`, `secret`, `token`, `authorization`, `cookie`, `databaseUrl`, etc.) are automatically redacted in structured logs.

See [docs/operations/SECURITY.md](./docs/operations/SECURITY.md) for planned Phase 03 authentication, RBAC, and tenant isolation requirements.
