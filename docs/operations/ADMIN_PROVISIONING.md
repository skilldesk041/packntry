# Super Admin Provisioning

Super Admin accounts cannot be created through any public registration endpoint.

## One-Time Local Provisioning Procedure

1. Ensure PostgreSQL is running and migrations (`npm run db:migrate`) have been applied.
2. Synchronize the canonical RBAC roles and permissions:
   ```bash
   npx tsx scripts/auth/sync-rbac.ts
   ```
3. Run the provisioning script with explicit environment variables (never commit these values):
   ```powershell
   $env:ADMIN_EMAIL="owner@your-domain.example"
   $env:ADMIN_PASSWORD="your-strong-passphrase-min-10-chars"
   $env:ADMIN_DISPLAY_NAME="Packntry Owner"
   npx tsx scripts/auth/provision-super-admin.ts
   Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD, Env:ADMIN_DISPLAY_NAME
   ```
4. The script refuses to run if a `super_admin` already exists and records `auth.super_admin.provisioned` in `audit.security_events`.
5. Enroll TOTP MFA via Better Auth before accessing `/su`.
