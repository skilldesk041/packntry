# Packntry Pre-Push Quality Gate & CI Guide

## Single Source of Truth Commands

- `npm run quality:quick` — Runtime check, secret scan, Prettier check, strict ESLint (`--max-warnings=0`), and TypeScript typecheck.
- `npm run quality:full` — Quick checks + Drizzle migration integrity, unit & route tests, `TEST_DATABASE_URL` migrations & DB tests (when configured), production build, and live server smoke test.
- `npm run quality:prepush` — Executed automatically by `.githooks/pre-push` before any `git push` (requires clean working tree).
- `npm run quality:ci` — Executed by `.github/workflows/ci.yml` (`TEST_DATABASE_URL` mandatory).

## Git Hooks Installation

```bash
npm run hooks:install
```

`prepare` in `package.json` also configures `git config core.hooksPath .githooks` automatically on `npm install` / `npm ci`.

## Branch Protection Recommendations (GitHub Settings)

Configure a GitHub repository ruleset on `main`:

- Require a pull request before merging.
- Require status checks to pass: `Format, Lint, Typecheck, Test, DB Migration & Build`.
- Block force pushes and branch deletions.
