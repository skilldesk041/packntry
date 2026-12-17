# Super Admin Operations Guide

## Access Requirements

1. Provision the initial Super Admin via `scripts/auth/provision-super-admin.ts`.
2. Enroll TOTP MFA before accessing `/su`.
3. Sign in at `/su/login`.

## Workflows

- **CMS & Product Publishing:** `POST /api/su/cms` and `POST /api/su/products` support `draft`, `published`, and `archived` states and automatically invalidate affected public routes.
- **Media Uploads:** `POST /api/su/media` validates PNG/JPEG/WebP magic bytes (max 5 MB) and stores files outside `public/` under `tmp/uploads/`.
- **Enquiries & Distributors:** `POST /api/su/enquiries` and `POST /api/su/distributors` enforce valid status transitions and record status/review history.
