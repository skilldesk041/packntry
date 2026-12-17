# Content & Media Management Operations

## Content Publishing (Pre-Phase 06)

- Until Phase 06 implements the Super Admin CMS UI, `platform.cms_pages`, `platform.site_settings`, `manufacturing.public_categories`, and `manufacturing.public_products` are managed via reviewed SQL or local administrative scripts.
- Only `status = 'published'` records are exposed on the public website.

## Media Strategy

- Use Next.js `<Image>` with explicit aspect ratios, `alt` text, and below-the-fold lazy loading when owner-supplied product/factory photography is added.
- Never hotlink uncontrolled third-party URLs or present stock/AI imagery as genuine Packntry factory photos.
- Production object storage (e.g., S3-compatible bucket) will be evaluated before Phase 08 product media uploads.
