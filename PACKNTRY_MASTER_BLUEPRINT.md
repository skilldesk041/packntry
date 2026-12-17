# PACKNTRY — MASTER PROJECT BLUEPRINT

> **Document Provenance Notice:**
> This initial working blueprint is reconstructed from the authoritative specification supplied during Phase 01 Project Bootstrap. Direct retrieval from the Notion source (`https://hazel-slayer-057.notion.site/Writing-43925dc66b2581e89bf8c491f0b3d6fe`) was unavailable in this environment, so this document has not yet been verified against the complete Notion page. No business requirements have been invented beyond the supplied specification.

**Version:** 1.0  
**Project:** Packntry  
**Development Approach:** Phase-wise, verified, production-oriented development  
**Technology Direction:** Next.js (App Router), React, TypeScript (strict mode), Tailwind CSS, PostgreSQL, Modular Monolith

---

## 1. Project Vision

Packntry is a parent business platform operating manufacturing, commerce, and independent software products.

The initial manufacturing business focuses on disposable paper products, including:

- Paper cups
- Paper plates
- Paper bowls
- Paper glasses
- Paper trays
- Paper containers
- Other packaging products

Packntry will initially operate its own single factory and serve B2B and B2C customers.

Packntry will also operate an independent software business, beginning with **Mera Vyapar**, a business billing and ERP SaaS product.

The platform must support future expansion without requiring unnecessary architectural reconstruction.

---

## 2. Business Domain Separation

Maintain three clear architectural boundaries:

### Domain A — Manufacturing and Commerce
- Products and categories
- Customers and distributors
- Suppliers and purchases
- Raw materials
- Inventory (raw materials, work-in-progress, finished goods)
- Manufacturing and production
- Quality control
- Sales and orders
- Dispatch
- Accounting and finance

### Domain B — SaaS Business
- Software products (beginning with Mera Vyapar)
- SaaS customers
- Subscription plans
- Billing
- Payments
- Entitlements
- Renewals
- Workspace management
- Customer support

### Domain C — Platform Administration
- Central administration
- User management
- Roles and permissions
- Platform configuration
- Website CMS
- Integration settings
- Security events
- Audit logs

**Strict Isolation Rule:** Manufacturing ERP and Mera Vyapar ERP must maintain independent operational data and tenant boundaries. Never mix their inventory, customer records, invoices, accounting, or business transactions. Shared platform infrastructure must not compromise authorization or data isolation.

---

## 3. Approved Portal Architecture

Only five main portals are approved:

| Portal | Route | Purpose |
|---|---|---|
| Public Corporate Website | `/` | Homepage, About Packntry, Product catalogue & details, Manufacturing info, Quality & standards, Business & distributor enquiries, Software products, Mera Vyapar landing page, Contact, Privacy policy, Terms & conditions |
| Customer Portal | `/customer` | Registration/login, profile, business details, product catalogue, enquiries, quotations, orders, invoices, payments, outstanding balances, delivery tracking, support, notifications |
| Factory and Owner Portal | `/factory` | Business dashboard, employees, products, customers, suppliers, purchases, raw material / WIP / finished goods inventory, manufacturing, BOM, quality control, sales, quotations & orders, dispatch, accounts & finance, expenses, GST & tax records, reports, business settings, audit logs |
| SaaS Management Portal | `/saas` | SaaS registration, workspace creation, product selection, subscription plans, free trials, billing history, payment history, renewals, upgrades/downgrades, coupons, entitlements, support, account settings (manages subscriptions, not the Mera Vyapar ERP workspace itself) |
| Super Admin Portal | `/su` | Platform overview, admin management, users, roles & permissions, product management, website CMS, business enquiries, distributor applications, SaaS product catalogue, SaaS plans, coupons, subscriptions, payment monitoring, integrations, audit logs, system health, security events, platform configuration |

Use permission-based modules inside one Factory Portal rather than creating unnecessary separate departmental portals.

---

## 4. Technology and Architecture

- **Framework:** Next.js with App Router
- **Frontend:** React
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS
- **Database Direction:** PostgreSQL
- **Validation:** Centralized schema validation
- **API & Services:** Next.js Route Handlers and server-side services
- **Version Control:** Git and GitHub
- **Architecture:** Modular monolith

**Unresolved Decisions (Pending Owner Approval in Relevant Phases):**
- Hosting provider
- Database hosting provider
- Authentication provider / strategy
- ORM / query builder
- Production deployment pipeline

Use stable and compatible dependencies. Avoid unnecessary paid services, microservices, infrastructure complexity, and duplicate frameworks.

---

## 5. Global Design System

Establish centralized design tokens and reusable component conventions.

**Provisional Brand Colors (Pending Owner Approval):**
- Primary: `#14532D`
- Secondary: `#0F172A`
- Accent: `#D97706`
- Background: `#F8FAF7`
- Surface: `#FFFFFF`
- Foreground: `#0F172A`
- Muted foreground: `#64748B`
- Border: `#E2E8F0`
- Success: `#16A34A`
- Warning: `#D97706`
- Danger: `#DC2626`
- Info: `#2563EB`

**Provisional Typography (Pending Owner Approval):**
- Headings: `Manrope`
- Body: `Inter`

Use a 4px spacing system, responsive layouts, semantic colors, accessible contrast, and centralized styling. Complete UI component development belongs to Phase 04. Do not duplicate component implementations across portals.

---

## 6. Performance and Cost Optimization

Treat infrastructure cost and application performance as permanent engineering requirements:

- Avoid unnecessary API requests and deduplicate identical requests.
- Reuse fresh cached data during repeated navigation; use targeted cache invalidation.
- Avoid unconditional fetching on every component mount and unnecessary polling.
- Avoid unnecessary database reads/writes, prevent N+1 queries, select only required fields, use appropriate indexes, and use server-side pagination.
- Debounce search requests.
- Prefer React Server Components where appropriate and minimize client-side JavaScript.
- Avoid unnecessary external services and measure performance using actual evidence.
- Never compromise financial accuracy, inventory consistency, permissions, or tenant isolation for caching.
- Never share private cached responses across unauthorized users or tenants.

---

## 7. Zero Dummy Policy

Never introduce fake customers, fake suppliers, fake products, fake orders, fake transactions, fabricated dashboard metrics, fake inventory, fake authentication, fake payment confirmations, fake subscription activation, fake API success responses, non-functional buttons presented as working features, or static arrays pretending to be database records.

Use genuine empty states when records do not exist and genuine error states when operations fail. Testing fixtures require explicit approval and must remain isolated from production. Never claim that an unverified implementation works.

---

## 8. Permanent AI Development Rules

Every AI coding agent must:
1. Inspect the repository before editing.
2. Read the master blueprint.
3. Respect existing working implementations.
4. Preserve unrelated user changes.
5. Avoid destructive actions without approval.
6. Work on only one approved phase.
7. Never start future phases automatically.
8. Implement real backend logic for business features.
9. Enforce server-side authorization.
10. Validate input on the server.
11. Handle failures transparently.
12. Verify all implementation claims.
13. Maintain documentation.
14. Generate a phase completion report.
15. Stop and wait for owner approval.

---

## 9. Complete 18-Phase Development Roadmap

1. **Phase 01 — Project Foundation:** Environment inspection, Git initialization, Next.js setup, TypeScript, Tailwind CSS, folder architecture, environment configuration, logging, error handling, root layout, responsive application shell, metadata foundation, documentation, build, lint, testing, and CI.
2. **Phase 02 — Database Architecture:** PostgreSQL connection, migration framework, schema conventions, users, companies, business-domain separation, tenant isolation, constraints, indexes, transactions, backup strategy, and database health verification.
3. **Phase 03 — Authentication and Security:** Registration, login, password security, sessions, account recovery, roles, permissions, server authorization, protected routes, audit events, rate limiting, and security testing.
4. **Phase 04 — Design System and UI Architecture:** Global colors, typography, responsive breakpoints, reusable components, layouts, navigation, forms, tables, modals, feedback states, and accessibility.
5. **Phase 05 — Public Corporate Website:** Homepage, company information, products, manufacturing, quality, contact, enquiries, distributor applications, Mera Vyapar landing page, SEO, sitemap, and CMS integration foundation.
6. **Phase 06 — Super Admin Portal:** Administration, users, permissions, CMS, product publishing, enquiries, SaaS configuration, integrations, audit logs, settings, and security monitoring.
7. **Phase 07 — Factory and Owner Portal Foundation:** Factory dashboard shell, owner navigation, employee access, permission-based modules, approval workflows, and operational settings.
8. **Phase 08 — Product and Master Management:** Categories, products, variants, SKUs, units, specifications, images, costs, selling prices, GST, packaging, and product status.
9. **Phase 09 — Customer and CRM:** Customer profiles, distributors, addresses, leads, enquiries, pricing, credit limits, follow-ups, and customer history.
10. **Phase 10 — Purchase and Supplier Management:** Suppliers, pricing, purchase requisitions, quotations, purchase orders, goods receipt, supplier invoices, returns, and outstanding balances.
11. **Phase 11 — Inventory Management:** Raw materials, work-in-progress, finished goods, stock ledger, movements, adjustments, reservations, valuation, reorder alerts, and reconciliation.
12. **Phase 12 — Manufacturing and Production:** BOM, BOM versions, production planning, material requirements, work orders, production batches, consumption, output, wastage, rejection, machine records, and production costing.
13. **Phase 13 — Quality Control and Dispatch:** Incoming quality checks, in-process inspection, finished product inspection, defects, batch approval, rejection handling, packaging, delivery challans, transport, and dispatch.
14. **Phase 14 — Sales and Orders:** Quotations, B2B/B2C orders, approvals, stock allocation, partial dispatch, invoices, returns, payments, receivables, and sales reports.
15. **Phase 15 — Accounts and Finance:** Chart of accounts, double-entry accounting, general ledger, customer and supplier ledgers, cash, bank, expenses, GST, credit notes, debit notes, reconciliation, trial balance, profit and loss, and balance sheet.
16. **Phase 16 — Mera Vyapar SaaS Platform:** Product landing page, feature catalogue, pricing, registration, trials, workspaces, subscriptions, payment gateway, verified webhooks, coupons, renewals, upgrades, downgrades, entitlements, and billing.
17. **Phase 17 — Customer Portal and Communication:** Customer login, dashboard, catalogue, enquiries, quotations, orders, invoices, payments, outstanding balances, tracking, support, notifications, email, and WhatsApp integration.
18. **Phase 18 — Integration, Audit and Production Launch:** End-to-end testing, portal integration, tenant isolation, permissions, database integrity, inventory reconciliation, manufacturing reconciliation, financial reconciliation, payment verification, security audit, performance testing, responsiveness, SEO, monitoring, backup and recovery, deployment, and go-live verification.

---

## 10. Cross-Phase Business Rules

- **Inventory:** Stock changes require valid stock transactions; stock history must be traceable; prevent unauthorized negative stock; support partial transactions where required; reconcile inventory against source documents.
- **Sales:** Enforce valid order status transitions; maintain unique invoice identifiers; verify payments; link returns to original transactions.
- **Manufacturing:** Use approved BOM versions; record material consumption; track wastage and rejection; receive finished goods through valid inventory transactions.
- **Finance:** Financial entries must balance; every financial transaction requires a source; posted records must not be silently overwritten; use auditable reversals and adjustments.
- **SaaS:** Subscription status must follow verified events; never trust frontend payment success alone; verify webhooks and enforce idempotency; enforce entitlements server-side; prevent cross-tenant data access.

---

## 11. Standard Phase Report Format

Every phase must generate `docs/phase-reports/PHASE_XX_REPORT.md` using these exact 19 sections:

1. Phase Objective
2. Initial Repository State
3. Work Completed
4. Files Created
5. Files Modified
6. Dependencies Added
7. Database Changes
8. API Changes
9. Business Rules Implemented
10. Security Measures
11. Tests Executed
12. Actual Test Results
13. Build and Lint Results
14. Known Issues
15. Unimplemented Requirements
16. Technical Debt
17. Risks and Dependencies
18. Next Phase Readiness
19. Owner Approval Required

Allowed test statuses: `PASS`, `FAIL`, `BLOCKED`, `NOT RUN`. Never report unexecuted tests as `PASS`.
