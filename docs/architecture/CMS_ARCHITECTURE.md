# CMS & Public Publication Architecture

## Tables

- `platform.cms_pages` — Structured sections (`jsonb`), SEO fields, and `draft | published | archived` status.
- `platform.site_settings` — Publicly configurable settings (e.g., `company_contact`) gated by `status = 'published'`.
- `manufacturing.public_categories` & `manufacturing.public_products` — Minimal public product publication model separate from future Phase 08 operational inventory/costing.
- `manufacturing.public_enquiries` & `manufacturing.distributor_applications` — Unified enquiry and distributor application persistence with unique reference numbers and idempotency keys.

## Visibility & Cache Rules

- Public queries in `src/modules/commerce/public-catalogue.ts` filter strictly on `status = 'published'`.
- Enquiry and distributor POST endpoints (`/api/public/enquiries`, `/api/public/distributor-applications`) enforce `Cache-Control: no-store`, Zod validation, rate limiting, and server-assigned initial statuses (`new` / `pending_review`).
- Phase 06 Super Admin CMS mutations will invalidate affected public routes when implemented.
