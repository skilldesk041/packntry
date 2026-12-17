import { execSync, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const mode = (process.argv[2] || "full").toLowerCase();
const requireDb = mode === "ci" || process.argv.includes("--require-db");
const allowSkipDb = mode === "quick" || (!requireDb && !process.env.TEST_DATABASE_URL);

const results = [];
const startedAt = Date.now();

function runCheck(name, command, extraEnv = {}) {
  const stepStart = Date.now();
  console.log(`\n==> [QUALITY GATE] ${name}`);
  const res = spawnSync(command, {
    shell: true,
    stdio: "inherit",
    env: { ...process.env, ...extraEnv },
  });
  const durationMs = Date.now() - stepStart;
  const status = res.status === 0 ? "PASS" : "FAIL";
  results.push({ name, status, exitCode: res.status ?? 1, durationMs });
  if (res.status !== 0) {
    throw new Error(`Quality check "${name}" failed with exit code ${res.status ?? 1}`);
  }
}

function checkRuntime() {
  const nodeMajor = Number(process.versions.node.split(".")[0]);
  const npmVersion = execSync("npm -v", { encoding: "utf8" }).trim();
  const npmMajor = Number(npmVersion.split(".")[0]);
  console.log(`Runtime: Node v${process.versions.node}, npm v${npmVersion}`);
  if (Number.isNaN(nodeMajor) || nodeMajor < 22 || nodeMajor >= 25) {
    throw new Error(`Unsupported Node.js version v${process.versions.node}. Expected >=22 <25.`);
  }
  if (Number.isNaN(npmMajor) || npmMajor < 10) {
    throw new Error(`Unsupported npm version v${npmVersion}. Expected >=10.`);
  }
  results.push({ name: "Runtime Version Check", status: "PASS", exitCode: 0, durationMs: 0 });
}

async function runSmokeTest() {
  const stepStart = Date.now();
  console.log("\n==> [QUALITY GATE] Production Server Startup & Smoke Test");
  const port = "3199";
  const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", port], {
    stdio: "ignore",
    env: { ...process.env, NODE_ENV: "production" },
  });

  try {
    let healthy = false;
    for (let i = 0; i < 25; i++) {
      await new Promise((r) => setTimeout(r, 400));
      try {
        const res = await fetch(`http://127.0.0.1:${port}/api/health`);
        if (res.status === 200) {
          healthy = true;
          break;
        }
      } catch {
        // retry
      }
    }
    if (!healthy) {
      throw new Error("Production server failed to respond 200 on /api/health");
    }

    for (const route of ["/", "/products", "/customer/login"]) {
      const r = await fetch(`http://127.0.0.1:${port}${route}`);
      if (r.status !== 200) {
        throw new Error(`Smoke test GET ${route} returned ${r.status}`);
      }
    }
    results.push({
      name: "Production Server Smoke Test",
      status: "PASS",
      exitCode: 0,
      durationMs: Date.now() - stepStart,
    });
  } finally {
    server.kill("SIGKILL");
  }
}

async function main() {
  let failed = false;
  try {
    checkRuntime();
    runCheck("Secret & Sensitive File Scan", "npm run quality:secrets");
    runCheck("Prettier Format Check", "npm run format:check");
    runCheck("Strict ESLint (--max-warnings=0)", "npm run lint");
    runCheck("TypeScript Typecheck", "npm run typecheck");

    if (mode === "quick") {
      return;
    }

    runCheck("Drizzle Migration Integrity", "npm run db:check");
    runCheck(
      "Unit & Route Integration Tests",
      "npx vitest run tests/unit tests/integration/routes-and-health.test.ts"
    );

    if (process.env.TEST_DATABASE_URL) {
      runCheck("Test DB Migrations", "npm run db:migrate", {
        DATABASE_MIGRATION_URL: process.env.TEST_DATABASE_URL,
      });
      runCheck("PostgreSQL Integration Tests", "npm run test:db");
    } else if (!allowSkipDb) {
      results.push({
        name: "PostgreSQL Integration Tests",
        status: "BLOCKED",
        exitCode: 1,
        durationMs: 0,
      });
      throw new Error("TEST_DATABASE_URL is required for mandatory database verification.");
    } else {
      console.warn(
        "\n[QUALITY GATE] Skipping live TEST_DATABASE_URL suite (TEST_DATABASE_URL not set)."
      );
      results.push({
        name: "PostgreSQL Integration Tests",
        status: "BLOCKED",
        exitCode: 0,
        durationMs: 0,
      });
    }

    runCheck("Production Build", "npm run build", { NODE_ENV: "production" });

    if (mode !== "ci") {
      await runSmokeTest();
    }
  } catch (err) {
    failed = true;
    console.error(`\n[QUALITY GATE FAILED] ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    const commitSha = (() => {
      try {
        return execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();
      } catch {
        return "uncommitted";
      }
    })();

    const report = {
      mode,
      commitSha,
      timestampUtc: new Date().toISOString(),
      nodeVersion: process.versions.node,
      totalDurationMs: Date.now() - startedAt,
      overallResult: failed ? "FAIL" : "PASS",
      checks: results,
    };

    try {
      fs.mkdirSync(path.join(process.cwd(), ".next"), { recursive: true });
      fs.writeFileSync(
        path.join(process.cwd(), ".next", "quality-report.json"),
        JSON.stringify(report, null, 2)
      );
    } catch {
      // ignore report write failure
    }

    if (failed) {
      process.exit(1);
    }
    console.log(`\n[QUALITY GATE PASSED] mode=${mode} duration=${report.totalDurationMs}ms`);
  }
}

void main();
