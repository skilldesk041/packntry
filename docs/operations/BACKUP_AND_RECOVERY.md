# Backup and Recovery Procedures

## Tooling

- Uses official PostgreSQL utilities: `pg_dump` and `pg_restore`.
- Backups are written to `tmp/backups/` (excluded from Git via `.gitignore`).

## Creating a Local Backup

```bash
npm run db:backup
```

This runs `scripts/db/backup.mjs`, which invokes `pg_dump --format=custom --no-owner` against `TEST_DATABASE_URL` or `DATABASE_URL`.

## Verifying Recovery (Isolated Restore Database)

Never restore over `packntry_dev` or production without explicit owner approval. Restore into a dedicated `*_restore_test` database:

```bash
createdb -U postgres packntry_restore_test
RESTORE_TEST_DATABASE_URL=postgresql://postgres:<PASSWORD>@localhost:5432/packntry_restore_test npm run db:restore:test tmp/backups/<backup-file>.dump
```

## Future Production Requirements

- Automated daily encrypted backups with off-site retention, point-in-time recovery (WAL archiving), and periodic automated restore drills.
