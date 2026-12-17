# Authorization Model & Tenant Isolation

## Principles

- **Deny by default:** All private portals (`/customer`, `/factory`, `/saas`, `/su`) require server-side session and authorization checks.
- **Platform vs. Organization Roles:** Platform roles (`super_admin`, `platform_admin`) live in `platform.user_platform_roles` and remain strictly separate from organization roles in `platform.membership_roles`.
- **Tenant Isolation:** Organization-scoped operations verify active membership (`platform.organization_memberships.status = 'active'`) and active organization (`platform.organizations.status = 'active'`) via `requireOrganizationMembership()` and `requirePermission()`.

## Role-Permission Matrix

| Role Code              | Scope        | Domain                 | Permissions                                                                                                                   |
| ---------------------- | ------------ | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `super_admin`          | Platform     | Platform               | All permissions (requires TOTP MFA for `/su`)                                                                                 |
| `platform_admin`       | Platform     | Platform               | `platform.users.read`, `platform.users.manage`, `platform.settings.manage`, `security.sessions.revoke`, `security.audit.read` |
| `factory_owner`        | Organization | Manufacturing/Commerce | `factory.portal.access`, `factory.members.manage`                                                                             |
| `factory_manager`      | Organization | Manufacturing/Commerce | `factory.portal.access`, `factory.members.manage`                                                                             |
| `factory_employee`     | Organization | Manufacturing/Commerce | `factory.portal.access`                                                                                                       |
| `customer_retail`      | Organization | Manufacturing/Commerce | `customer.portal.access`, `customer.profile.read_own`, `customer.profile.update_own`                                          |
| `customer_business`    | Organization | Manufacturing/Commerce | `customer.portal.access`, `customer.profile.read_own`, `customer.profile.update_own`                                          |
| `customer_distributor` | Organization | Manufacturing/Commerce | `customer.portal.access`, `customer.profile.read_own`, `customer.profile.update_own`                                          |
| `saas_owner`           | Organization | SaaS                   | `saas.portal.access`, `saas.workspace.manage`                                                                                 |
| `saas_admin`           | Organization | SaaS                   | `saas.portal.access`, `saas.workspace.manage`                                                                                 |
| `saas_member`          | Organization | SaaS                   | `saas.portal.access`                                                                                                          |

## Portal Access Rules

- `/` — Public, no auth DB queries.
- `/customer` — Customer login & public registration (`/customer/login`, `/customer/register`).
- `/factory` — Login only (`/factory/login`); employee onboarding is invitation-only (`createFactoryInvitation` / `acceptFactoryInvitation`).
- `/saas` — SaaS login & public registration (`/saas/login`, `/saas/register`).
- `/su` — Restricted admin login (`/su/login`) requiring `super_admin` or `platform_admin` + TOTP MFA (`requireSuperAdminWithMfa()`).
