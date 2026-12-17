# Authentication Setup & Operations

## Environment Variables

Configure in `.env.local` (never commit):

- `BETTER_AUTH_SECRET`: Cryptographically random secret (minimum 32 characters).
- `BETTER_AUTH_URL`: Canonical origin URL (defaults to `NEXT_PUBLIC_APP_URL`).
- `AUTH_SESSION_MAX_AGE_SECONDS`: Default `604800` (7 days).
- `AUTH_ADMIN_SESSION_MAX_AGE_SECONDS`: Default `28800` (8 hours).
- `EMAIL_PROVIDER`: Keep `unconfigured` locally until an approved SMTP/Resend transport is attached.
- `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX_ATTEMPTS`: Process-local sliding window defaults (`900000` ms / `10` attempts).

## Secret Rotation

1. Generate a new 32+ byte hex secret.
2. Update `BETTER_AUTH_SECRET` in the target environment and restart the server.
3. Existing sessions signed with the previous secret are invalidated, requiring re-authentication.
