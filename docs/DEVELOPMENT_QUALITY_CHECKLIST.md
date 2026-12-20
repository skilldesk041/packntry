# Packntry Development Quality Checklist

Every feature, bug fix, phase, and release MUST complete both the automated checks (`npm run quality:check`) and manual verification items below before merging or pushing.

## Automated Checks (Enforced by `npm run quality:check` & `.githooks/`)

- [ ] Dependencies installed correctly (`npm ci` / `node_modules` intact).
- [ ] Lockfile synchronized (`package-lock.json` present and clean).
- [ ] Environment variables validated (`tests/unit/config.test.ts`).
- [ ] No secrets committed & no merge conflict markers (`npm run quality:secrets`).
- [ ] Database schema validated (`src/server/db/schema/`).
- [ ] Database migrations validated (`npm run db:check` & `npm run db:migrate` when `TEST_DATABASE_URL` is set).
- [ ] TypeScript checks passed (`npm run typecheck`).
- [ ] ESLint checks passed (`npm run lint` — `--max-warnings=0`).
- [ ] Formatting checks passed (`npm run format:check`).
- [ ] Unit tests passed (`npx vitest run tests/unit tests/integration/routes-and-health.test.ts`).
- [ ] Integration tests passed (`npm run test:db` against `TEST_DATABASE_URL`).
- [ ] Existing regression tests passed.
- [ ] Security checks passed (`npm run quality:secrets`).
- [ ] Production build passed (`npm run build`).
- [ ] Production smoke tests passed (`/api/health`, `/`, `/products`, `/customer/login`).

## Manual & Domain Verification Requirements

- [ ] Existing architecture reviewed.
- [ ] Previous phase functionality preserved.
- [ ] Authentication verified across affected portals.
- [ ] Authorization verified server-side (`requireFactoryContext`, `requirePortalSession`).
- [ ] Organization isolation verified (strict `organization_id` scoping; zero cross-tenant leakage).
- [ ] API validation verified (Zod schemas + structured error handling).
- [ ] Documentation updated (`CURRENT_PROJECT_STATE.md`, `NEXT_TASK.md`, phase reports).
- [ ] Git hooks verified (`git config --get core.hooksPath` returns `.githooks`).
- [ ] Complete pre-push quality gate passed (`npm run quality:check`).
- [ ] GitHub Actions CI passed (`.github/workflows/ci.yml`).
- [ ] No unresolved release-blocking issues.
