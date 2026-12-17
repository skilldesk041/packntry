# Super Admin Portal Architecture

## Routes & Protection

All 20 `/su/*` routes are wrapped in `SuperAdminShell` (`src/components/su/SuperAdminShell.tsx`), which enforces `getSession()` + `requireSuperAdminWithMfa()` (requiring `super_admin` or `platform_admin` role and `twoFactorEnabled === true`). Unauthenticated users redirect to `/su/login`; unauthorized users redirect to `/auth/access-denied`.

## Administrative Modules

- **Platform:** `/su` (Overview), `/su/users`, `/su/admins`, `/su/roles`, `/su/organizations`
- **Business & Content:** `/su/website`, `/su/media`, `/su/products`, `/su/enquiries`, `/su/distributors`
- **Software (Config Only):** `/su/software`, `/su/plans`, `/su/coupons`, `/su/subscriptions` (Phase 16 unavailable state), `/su/payments` (Phase 16 unavailable state)
- **System:** `/su/integrations`, `/su/audit-logs`, `/su/security`, `/su/system-health`, `/su/settings`

## Mutation & Audit Controls

- Every mutation route under `/api/su/*` uses `handleAdminMutation()` with Zod validation, server-side `requireSuperAdminWithMfa()`, transactional updates (`withTransaction()`), `audit.security_events` logging, and targeted `revalidatePath()` invalidation for CMS/catalogue updates.
- `updateUserStatus()` protects the final active `super_admin` from accidental suspension.
