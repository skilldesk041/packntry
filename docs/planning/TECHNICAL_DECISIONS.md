# Technical Decisions

## Approved in Phase 01 & Phase 02

- **Framework:** Next.js `16.5.2` (App Router), React `19.3.1`, TypeScript `strict` mode.
- **Styling:** Tailwind CSS `4.3.3` with centralized CSS design tokens (`src/styles/tokens.css`).
- **Provisional Brand Colors & Typography (Approved):** `#14532D` (Primary), `#0F172A` (Secondary), `#D97706` (Accent), `#F8FAF7` (Background); `Manrope` (Headings), `Inter` (Body).
- **Database & ORM (Approved in Phase 02):** PostgreSQL (Local PostgreSQL for development), Drizzle ORM (`drizzle-orm` + `pg`), Drizzle Kit (`drizzle-kit`), existing Zod validation.
- **Data Isolation (Approved in Phase 02):** Packntry main PostgreSQL database with logical schemas (`platform`, `manufacturing`, `saas`, `audit`), plus an independent Mera Vyapar operational ERP database (not provisioned in Phase 02).
- **Authentication (Implemented in Phase 03):** Better Auth `1.7.30` with Drizzle ORM adapter (`@better-auth/drizzle-adapter`), database-backed sessions, `scrypt` password hashing, and `twoFactor()` TOTP MFA plugin.

## Pending Owner Approval (For Future Phases)

1. **Email Delivery Provider** (SMTP / Resend credentials for verification & password reset emails).
2. **Cloud Database Hosting & Production Application Hosting** (required for deployment phases).
3. **Master Blueprint Verification** against the Notion source (`https://hazel-slayer-057.notion.site/Writing-43925dc66b2581e89bf8c491f0b3d6fe`).
