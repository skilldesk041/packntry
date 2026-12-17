import { spawnSync } from "node:child_process";

const restoreUrl = process.env.RESTORE_TEST_DATABASE_URL?.trim();
const dumpFile = process.argv[2];

if (!restoreUrl || !dumpFile) {
  console.error(
    "Usage: RESTORE_TEST_DATABASE_URL=postgresql://.../packntry_restore_test node scripts/db/restore-test.mjs <dump-file>"
  );
  process.exit(1);
}

const parsed = new URL(restoreUrl);
const dbName = parsed.pathname.replace(/^\//, "");
if (!dbName.endsWith("_restore_test")) {
  console.error(`REFUSED: Target database "${dbName}" must end with "_restore_test".`);
  process.exit(1);
}

const result = spawnSync(
  "pg_restore",
  ["--clean", "--if-exists", "--no-owner", "--dbname", restoreUrl, dumpFile],
  { stdio: "inherit" }
);

if (result.error) {
  console.error(`ERROR: pg_restore failed to start (${result.error.message}).`);
  process.exit(1);
}

if (result.status !== 0) {
  console.error(`ERROR: pg_restore exited with code ${result.status}.`);
  process.exit(1);
}

console.info(`OK: Backup restored into isolated database "${dbName}".`);
