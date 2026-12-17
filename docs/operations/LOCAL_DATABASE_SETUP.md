# Local PostgreSQL Setup (Windows 11)

## 1. Install PostgreSQL 17

Because PostgreSQL is not currently installed on this workstation and Windows service installation requires Administrator privileges:

1. Open an **Administrator PowerShell** terminal and run:
   ```powershell
   winget install PostgreSQL.PostgreSQL.17
   ```
   _(Or download the official Windows x86-64 installer from https://www.postgresql.org/download/windows/.)_
2. During setup, record your `postgres` superuser password and keep the default port `5432`.
3. Add PostgreSQL's `bin` directory (typically `C:\Program Files\PostgreSQL\17\bin`) to your System `PATH` so `psql`, `pg_dump`, and `pg_restore` are available.
4. Verify installation in a new terminal:
   ```powershell
   Get-Service postgresql*
   psql --version
   ```

## 2. Provision Databases and Least-Privilege Roles

1. Review `scripts/db/provision-roles.sql` and replace the placeholder passwords (`CHANGE_ME_MIGRATOR`, `CHANGE_ME_APP`, `CHANGE_ME_TESTER`).
2. Run the script as the `postgres` superuser:
   ```powershell
   psql -U postgres -h localhost -f scripts/db/provision-roles.sql
   ```

## 3. Configure `.env.local`

Copy `.env.example` to `.env.local` and set your local credentials (never commit `.env.local`):

```env
DATABASE_URL=postgresql://packntry_app:<APP_PASSWORD>@localhost:5432/packntry_dev
DATABASE_MIGRATION_URL=postgresql://packntry_migrator:<MIGRATOR_PASSWORD>@localhost:5432/packntry_dev
TEST_DATABASE_URL=postgresql://packntry_tester:<TESTER_PASSWORD>@localhost:5432/packntry_test
DB_SSL_MODE=disable
```

## 4. Apply Migrations & Verify

```bash
npm run db:check
npm run db:migrate
npm run db:health
npm run test:db
```
