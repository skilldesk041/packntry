# Business Domain Isolation

Packntry operates three strictly bounded domains:

1. **Manufacturing & Commerce (`manufacturing`, `commerce`):**
   - Disposable paper products (cups, plates, bowls, glasses, trays, containers), raw materials, suppliers, purchases, inventory (RM/WIP/FG), manufacturing, quality control, B2B/B2C orders, dispatch, and factory accounting.
2. **SaaS Business (`saas`):**
   - Software products (starting with Mera Vyapar), SaaS customers, plans, subscriptions, billing, payments, entitlements, renewals, and workspace provisioning.
   - Note: `/saas` manages subscriptions and access; it is not the Mera Vyapar operational ERP workspace.
3. **Platform Administration (`platform`):**
   - Identity, RBAC, platform configuration, website CMS, integrations, security events, and audit logs.

## Isolation Rules

- Manufacturing ERP records and SaaS customer business records must never be mixed.
- Cross-module imports between `manufacturing`/`commerce` and `saas` are prohibited.
- Shared platform capabilities (`platform/`, `src/server/`) must enforce tenant and authorization boundaries on every operation.
