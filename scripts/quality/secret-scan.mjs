import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const FORBIDDEN_TRACKED_FILES = new Set([".env", ".env.local", ".env.production"]);

const SECRET_PATTERNS = [
  { name: "Private Key Block", regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  {
    name: "PostgreSQL Credential URL",
    regex:
      /postgres(?:ql)?:\/\/[^:\s]+:[^@\s]{6,}@(?!(?:localhost|127\.0\.0\.1|YOUR_PROD_DB_HOST))/i,
  },
  { name: "AWS Access Key ID", regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "GitHub Personal Access Token", regex: /\bgh[pousr]_[A-Za-z0-9]{30,}\b/ },
];

const filesRaw = execSync("git ls-files", { encoding: "utf8" });
const files = filesRaw
  .split(/\r?\n/)
  .map((f) => f.trim())
  .filter(Boolean);

const findings = [];

for (const rel of files) {
  const base = path.basename(rel);
  if (
    FORBIDDEN_TRACKED_FILES.has(base) ||
    (/^\.env\..+\.local$/.test(base) && base !== ".env.example")
  ) {
    findings.push(`${rel}: forbidden environment file is tracked in Git`);
    continue;
  }

  if (/\.(png|jpg|jpeg|webp|ico|svg|woff2?|pdf|lock)$/i.test(rel) || rel === "package-lock.json") {
    continue;
  }

  let content = "";
  try {
    content = fs.readFileSync(rel, "utf8");
  } catch {
    continue;
  }

  for (const pat of SECRET_PATTERNS) {
    if (pat.regex.test(content)) {
      // Allow documented CI/test fixture URLs with explicit ci/test passwords
      if (
        pat.name === "PostgreSQL Credential URL" &&
        (rel.startsWith("docs/") ||
          rel.startsWith(".github/") ||
          rel.startsWith("tests/") ||
          rel === ".env.example")
      ) {
        continue;
      }
      findings.push(`${rel}: matched ${pat.name}`);
    }
  }

  if (rel !== "scripts/quality/secret-scan.mjs" && /^(<{7} |={7}$|>{7} )/m.test(content)) {
    findings.push(`${rel}: unresolved Git merge conflict marker detected`);
  }
}

if (findings.length > 0) {
  console.error("SECRET SCAN FAILED:");
  for (const item of findings) {
    console.error(` - ${item}`);
  }
  process.exit(1);
}

console.log(`Secret scan passed (${files.length} tracked files checked).`);
