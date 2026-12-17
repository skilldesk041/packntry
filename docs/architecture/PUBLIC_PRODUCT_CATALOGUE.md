# Packntry Public Product Catalogue & Detail Architecture

## Routes

- `/products` (`src/app/products/page.tsx`): Server-rendered catalogue with URL-driven `category`, `search`, `material`, `sort`, and bounded `page` (`12` per page, max `24`).
- `/products/[slug]` (`src/app/products/[slug]/page.tsx`): Server-rendered product detail page with `generateMetadata` (canonical URL, Open Graph), `Product` JSON-LD, breadcrumbs, image gallery + lightbox, variant selection, sticky quote card, desktop tabs / mobile accordions, and related products.

## Data Isolation & Zero Dummy Policy

- Queries in `src/modules/commerce/public-catalogue.ts` project only approved `manufacturing.public_categories` and `manufacturing.public_products` columns (`status = 'published'`).
- Private operational fields (`referencePurchaseCost`, supplier data, internal stock quantities) are never queried or exposed.
- Grid/list view switching, gallery image selection, tab/accordion toggling, and variant selection run purely in local React state (`0` DB reads/writes).
- Enquiry submission reuses `/api/public/enquiries` with server-side Zod validation, rate limiting, and idempotency keys.
