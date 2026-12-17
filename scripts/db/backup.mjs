import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const sourceUrl = process.env.TEST_DATABASE_URL?.trim() || process.env.DATABASE_URL?.trim();
if (!sourceUrl) {
  console.error("BLOCKED: Set TEST_DATABASE_URL or DATABASE_URL before running backup.");
  process.exit(1);
}

const backupDir = path.resolve(process.cwd(), "tmp", "backups");
fs.mkdirSync(backupDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const outFile = path.join(backupDir, `packntry-backup-${stamp}.dump`);

const result = spawnSync(
  "pg_dump",
  ["--format=custom", "--no-owner", `--file=${outFile}`, sourceUrl],
  {
    stdio: "inherit",
  }
);

if (result.error) {
  console.error(
    `ERROR: pg_dump failed to start (${result.error.message}). Is PostgreSQL installed and in PATH?`
  );
  process.exit(1);
}

if (result.status !== 0) {
  console.error(`ERROR: pg_dump exited with code ${result.status}.`);
  process.exit(1);
}

console.info(`OK: Backup created at ${outFile}`);
