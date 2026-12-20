# PacknTry Production Deployment Guide

## 1. Prerequisites

- Node.js `>=22.0.0` (verified on Node 24 in CI) and npm `>=10.0.0`
- PostgreSQL 16/17 (Neon Postgres with `sslmode=verify-full`)
- AWS S3 / Neon Object Storage credentials (optional for media upload)
- Firebase Auth project + Better Auth secret (`BETTER_AUTH_SECRET` >= 32 chars)
- Razorpay test/live keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) — keep live keys disabled until explicit owner sign-off.

## 2. Pre-Deployment Verification

```bash
npm ci
npm run db:check
npm run quality:check
```

## 3. Database Migration & Backup

1. Create a pre-release backup: `npm run db:backup`
2. Apply pending Drizzle migrations: `npm run db:migrate`
3. Verify schema & connectivity: `npm run db:health`

## 4. Production Build & Smoke Check

```bash
npm run build
npm run start
```

Verify `/api/health`, `/`, `/products`, `/customer/login`, and `/su/system-health` return expected responses.

## 5. Rollback Plan

1. Revert application deployment to the previous verified release tag.
2. Do not run destructive SQL down-migrations on production without restoring from the pre-release backup into an isolated staging DB first.
