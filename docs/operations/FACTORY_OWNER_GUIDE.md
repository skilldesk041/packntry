# Factory Owner Provisioning & Operations Guide

## One-Time Factory Owner Provisioning

1. Ensure the target user exists and is `active` in `platform.users`, and `npx tsx scripts/auth/sync-rbac.ts` has been run.
2. Run:
   ```powershell
   $env:OWNER_EMAIL="owner@your-domain.example"
   $env:FACTORY_NAME="Packntry Packaging Unit"
   npx tsx scripts/factory/provision-factory-owner.ts
   Remove-Item Env:OWNER_EMAIL, Env:FACTORY_NAME
   ```
3. The script atomically creates the `packntry_internal` organization, `factory_profiles`, active `organization_memberships`, `factory_owner` role assignment, `EMP-0001` employee record, and `factory.owner.provisioned` audit event.
