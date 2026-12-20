import { execSync, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const mode = (process.argv[2] || "check").toLowerCase();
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
    throw new Error(
      `Quality check "${name}" failed (command: ${command}, exit code: ${res.status ?? 1})`
    );
  }
}

function checkRuntimeAndLockfile() {
  const stepStart = Date.now();
  const nodeMajor = Number(process.versions.node.split(".")[0]);
  const npmVersion = execSync("npm -v", { encoding: "utf8" }).trim();
  const npmMajor = Number(npmVersion.split(".")[0]);

  if (Number.isNaN(nodeMajor) || nodeMajor < 22) {
    results.push({
      name: "Dependency Validation",
      status: "FAIL",
      exitCode: 1,
      durationMs: Date.now() - stepStart,
    });
    throw new Error(`Unsupported Node.js version v${process.versions.node}. Expected >=22.`);
  }
  if (Number.isNaN(npmMajor) || npmMajor < 10) {
    results.push({
      name: "Dependency Validation",
      status: "FAIL",
      exitCode: 1,
      durationMs: Date.now() - stepStart,
    });
    throw new Error(`Unsupported npm version v${npmVersion}. Expected >=10.`);
  }
  if (!fs.existsSync(path.join(process.cwd(), "package-lock.json"))) {
    results.push({
      name: "Dependency Validation",
      status: "FAIL",
      exitCode: 1,
      durationMs: Date.now() - stepStart,
    });
    throw new Error("package-lock.json is missing.");
  }

  results.push({
    name: "Dependency Validation",
    status: "PASS",
    exitCode: 0,
    durationMs: Date.now() - stepStart,
  });
}

async function runSmokeTest() {
  const stepStart = Date.now();
  console.log("\n==> [QUALITY GATE] Smoke Tests");
  const port = "3199";
  const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", port], {
    stdio: "ignore",
    env: { ...process.env, NODE_ENV: "production" },
  });

  try {
    let healthy = false;
    let healthStatus = 0;
    for (let i = 0; i < 60; i++) {
      await new Promise((r) => setTimeout(r, 500));
      try {
        const res = await fetch(`http://127.0.0.1:${port}/api/health`);
        if (res.status === 200 || res.status === 503) {
          const data = await res.json().catch(() => null);
          if (data && typeof data.status === "string") {
            healthy = true;
            healthStatus = res.status;
            break;
          }
        }
      } catch {
        // retry
      }
    }
    if (!healthy) {
      results.push({
        name: "Smoke Tests",
        status: "FAIL",
        exitCode: 1,
        durationMs: Date.now() - stepStart,
      });
      throw new Error(
        "Production server failed to respond with valid health payload on /api/health"
      );
    }
    console.log(`Smoke test /api/health responded ${healthStatus}`);

    for (const route of ["/", "/products", "/customer/login"]) {
      const r = await fetch(`http://127.0.0.1:${port}${route}`);
      if (r.status !== 200) {
        results.push({
          name: "Smoke Tests",
          status: "FAIL",
          exitCode: 1,
          durationMs: Date.now() - stepStart,
        });
        throw new Error(`Smoke test GET ${route} returned ${r.status}`);
      }
    }

    results.push({
      name: "Smoke Tests",
      status: "PASS",
      exitCode: 0,
      durationMs: Date.now() - stepStart,
    });
  } finally {
    server.kill("SIGKILL");
  }
}

function printQualityReport(failed, errorMessage) {
  console.log("\n==================================================");
  console.log("PACKNTRY QUALITY GATE");
  console.log("==================================================");
  for (const item of results) {
    console.log(`${item.name} — ${item.status} (${item.durationMs}ms)`);
  }
  console.log("--------------------------------------------------");
  if (failed) {
    console.log("FINAL RESULT: QUALITY GATE FAILED");
    console.log("GIT PUSH: BLOCKED");
    if (errorMessage) {
      console.error(`FAILURE DETAILS: ${errorMessage}`);
    }
  } else {
    console.log("FINAL RESULT: ALL CHECKS PASSED");
    console.log("GIT PUSH: ALLOWED");
  }
  console.log("==================================================\n");
}

async function main() {
  let failed = false;
  let errorMessage = "";
  const stepName = mode === "step" ? (process.argv[3] || "").toLowerCase() : null;
  try {
    if (stepName) {
      switch (stepName) {
        case "deps":
          checkRuntimeAndLockfile();
          break;
        case "env":
          runCheck("Environment Validation", "npx vitest run tests/unit/config.test.ts");
          break;
        case "secrets":
          runCheck("Security Checks", "npm run quality:secrets");
          break;
        case "schema":
          runCheck("Database Schema", "npm run db:check");
          break;
        case "typecheck":
          runCheck("TypeScript", "npm run typecheck");
          break;
        case "lint":
          runCheck("ESLint", "npm run lint");
          break;
        case "format":
          runCheck("Formatting", "npm run format:check");
          break;
        case "unit":
          runCheck(
            "Unit Tests",
            "npx vitest run tests/unit tests/integration/routes-and-health.test.ts"
          );
          break;
        case "db":
          runCheck("Test DB Migrations", "npm run db:migrate", {
            DATABASE_MIGRATION_URL: process.env.TEST_DATABASE_URL,
          });
          runCheck("Integration Tests", "npm run test:db");
          break;
        case "build":
          runCheck("Production Build", "npm run build", { NODE_ENV: "production" });
          break;
        case "smoke":
          await runSmokeTest();
          break;
        default:
          throw new Error(`Unknown quality gate step: ${stepName}`);
      }
      return;
    }

    checkRuntimeAndLockfile();
    runCheck("Environment Validation", "npx vitest run tests/unit/config.test.ts");
    runCheck("Security Checks", "npm run quality:secrets");
    runCheck("Database Schema", "npm run db:check");
    runCheck("TypeScript", "npm run typecheck");
    runCheck("ESLint", "npm run lint");
    runCheck("Formatting", "npm run format:check");

    if (mode === "quick") {
      return;
    }

    runCheck("Unit Tests", "npx vitest run tests/unit tests/integration/routes-and-health.test.ts");

    if (process.env.TEST_DATABASE_URL) {
      runCheck("Test DB Migrations", "npm run db:migrate", {
        DATABASE_MIGRATION_URL: process.env.TEST_DATABASE_URL,
      });
      runCheck("Integration Tests", "npm run test:db");
    } else if (!allowSkipDb) {
      results.push({
        name: "Integration Tests",
        status: "FAIL",
        exitCode: 1,
        durationMs: 0,
      });
      throw new Error("TEST_DATABASE_URL is required for mandatory database integration tests.");
    } else {
      results.push({
        name: "Integration Tests",
        status: "SKIPPED (TEST_DATABASE_URL not configured)",
        exitCode: 0,
        durationMs: 0,
      });
    }

    runCheck("Production Build", "npm run build", { NODE_ENV: "production" });
    await runSmokeTest();
  } catch (err) {
    failed = true;
    errorMessage = err instanceof Error ? err.message : String(err);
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

    printQualityReport(failed, errorMessage);
    if (failed) {
      process.exit(1);
    }
  }
}

void main();
