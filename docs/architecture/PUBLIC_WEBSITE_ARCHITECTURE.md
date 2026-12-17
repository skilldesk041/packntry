# Public Website Architecture

## Approved Public Routes (13 Routes)

- `/` — Corporate homepage (Hero, Business Divisions, Published Categories, Manufacturing/Quality/B2B/Distributor overview, Contact CTA)
- `/about` — Company overview (CMS-backed with safe fallback)
- `/products` — Database-backed public product catalogue (category filter, bounded pagination)
- `/products/[slug]` — Published product details (`notFound()` for draft/archived/unknown slugs)
- `/manufacturing` — Manufacturing overview
- `/quality` — Quality & inspection standards
- `/business` — B2B & wholesale quotation enquiry page
- `/distributors` — Distributor application page
- `/software` — Software products overview
- `/software/mera-vyapar` — Mera Vyapar landing page
- `/contact` — General contact page & configured company contact details
- `/privacy` & `/terms` — Draft legal policy pages pending legal/owner review

## SEO & Crawling

- `src/app/sitemap.ts` includes only public routes and `published` product slugs.
- `src/app/robots.ts` disallows `/su`, `/factory`, `/customer`, `/saas`, `/auth`, `/api`, and `/dev`.
- Structured data (`Organization` JSON-LD) on `/` contains only verified identity fields.
