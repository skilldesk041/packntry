# Authentication Architecture

## Framework & Persistence

Packntry uses **Better Auth (`1.7.30`)** integrated with **Drizzle ORM (`@better-auth/drizzle-adapter`)** and **PostgreSQL** (`platform.users`, `platform.sessions`, `platform.accounts`, `platform.verifications`, `platform.two_factors`).

## Account States

`platform.users.status` is constrained to:

- `pending` — Newly registered, awaiting email verification / activation.
- `active` — Verified and permitted to access authorized portals.
- `suspended` — Temporarily blocked from portal access.
- `deactivated` — Permanently disabled.

## Password Security

- Uses Better Auth's built-in memory-hard password hashing (`scrypt`) stored in `platform.accounts.password`.
- Enforces minimum 10 characters and maximum 128 characters.
- Plaintext passwords are never stored, logged, or returned.

## Session Lifecycle

- Database-backed sessions (`platform.sessions`) with HttpOnly cookies, `SameSite` protection, and `Secure` cookies in production.
- `cookieCache` is disabled so session revocation and account suspension take effect immediately.
- Default lifetime: `AUTH_SESSION_MAX_AGE_SECONDS=604800` (7 days), refreshed at most once per 24 hours (`updateAge: 86400`) to avoid per-request writes.
- Request-scoped deduplication via React `cache()` in `src/server/auth/guards.ts` (`getSession()`).

```mermaid
sequenceDiagram
    participant U as Browser
    participant API as /api/auth/[...all]
    participant DB as PostgreSQL (platform.sessions)
    U->>API: POST /api/auth/sign-in/email
    API->>DB: Verify scrypt password & account
    API->>DB: Create session + audit.security_events
    API-->>U: Set HttpOnly session cookie
    U->>API: Request protected portal (/customer, /factory, /saas, /su)
    API->>DB: getSession() (deduplicated per request via React cache)
    DB-->>API: Validated user & status
```
