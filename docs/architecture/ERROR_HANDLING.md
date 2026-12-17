# Error Handling and Logging

## Error Classification (`src/server/errors.ts`)

- `ConfigurationError` (500, internal message hidden in production)
- `ValidationError` (400, safe validation message exposed)
- `NotFoundError` (404)
- `UnavailableError` (503)
- `AppError` base class with `code`, `statusCode`, and `exposeMessage`.

## UI Error Boundaries

- `src/app/not-found.tsx` — 404 boundary.
- `src/app/error.tsx` — Route-segment error boundary (safe message, retry action, no stack trace).
- `src/app/global-error.tsx` — Root fallback error boundary.

## Structured Logging (`src/server/logger.ts`)

- Server-only JSON logger (`debug`, `info`, `warn`, `error`) gated by `LOG_LEVEL`.
- Automatically redacts sensitive keys (`password`, `secret`, `token`, `authorization`, `cookie`, `apiKey`, `databaseUrl`, etc.).
