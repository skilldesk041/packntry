import fs from "node:fs";
import path from "node:path";

function main(): void {
  const drizzleDir = path.resolve(process.cwd(), "drizzle");
  const journalPath = path.join(drizzleDir, "meta", "_journal.json");

  if (!fs.existsSync(journalPath)) {
    console.error("ERROR: Missing drizzle/meta/_journal.json. Run `npm run db:generate` first.");
    process.exit(1);
  }

  const journal = JSON.parse(fs.readFileSync(journalPath, "utf8")) as {
    entries?: Array<{ tag: string }>;
  };
  const entries = journal.entries ?? [];
  if (entries.length === 0) {
    console.error("ERROR: No migrations recorded in drizzle/meta/_journal.json.");
    process.exit(1);
  }

  for (const entry of entries) {
    const sqlPath = path.join(drizzleDir, `${entry.tag}.sql`);
    if (!fs.existsSync(sqlPath)) {
      console.error(`ERROR: Missing migration SQL file: ${sqlPath}`);
      process.exit(1);
    }
  }

  console.info(
    `OK: Verified ${entries.length} Drizzle migration(s) in drizzle/meta/_journal.json.`
  );
}

main();
