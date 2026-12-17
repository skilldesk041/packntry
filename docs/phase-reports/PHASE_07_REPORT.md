# PHASE 07 REPORT — FACTORY / OWNER PORTAL

## 1. Phase Objective

Implement the Factory / Owner Portal (`/factory/*`) foundation for Packntry, including factory profile & settings, concurrency-safe employee code generation, employee management & self-service profile, department management, reporting hierarchy cycle protection, factory RBAC permissions, generic approval request/decision infrastructure, organization-scoped activity history, and owner provisioning CLI.

## 2. Initial Repository State

- Phases 01–06 implemented; Phase 01 and Phase 02 code approved by owner; live PostgreSQL 17 installation on this Windows 11 workstation remains pending.

## 3. Work Completed

- Extended `PERMISSION_CODES` and `ROLE_PERMISSION_MATRIX` in `src/server/auth/constants.ts` with 14 granular `factory.*` permissions across `factory_owner`, `factory_manager`, and `factory_employee`.
- Updated `PORTAL_NAVIGATION.factory` in `src/config/navigation.ts` with the 8 active Phase 07 navigation destinations (no dead links to future modules).
- Created Phase 07 Drizzle tables (`manufacturing.factory_profiles`, `manufacturing.factory_departments`, `manufacturing.factory_employees`, `manufacturing.approval_policies`, `manufacturing.approval_requests`, `manufacturing.approval_decisions`) and generated `drizzle/0005_rich_blue_blade.sql`.
- Implemented Zod validations & cycle/transition helpers (`src/validations/factory.ts`), request-scoped factory authorization (`src/modules/manufacturing/factory-context.ts`), and transactional audited services (`src/modules/manufacturing/factory-service.ts`).
- Implemented `/api/factory/*` route handlers (`_helpers.ts`, `employees`, `departments`, `approvals`, `settings`, `profile`) and one-time owner provisioning CLI (`scripts/factory/provision-factory-owner.ts`).
- Implemented `FactoryShell.tsx` and all 10 `/factory/*` portal routes (`/factory`, `/factory/employees`, `/factory/employees/[id]`, `/factory/departments`, `/factory/roles`, `/factory/approvals`, `/factory/approvals/[id]`, `/factory/activity`, `/factory/settings`, `/factory/profile`).
- Added unit tests (`tests/unit/factory-portal.test.ts`), PostgreSQL integration tests (`tests/integration/database/factory-portal.test.ts`), and documentation (`FACTORY_PORTAL_ARCHITECTURE.md`, `APPROVAL_ARCHITECTURE.md`, `FACTORY_OWNER_GUIDE.md`).

## 4. Files Created

- Schema & Migration: `src/server/db/schema/manufacturing/factory.ts`, `drizzle/0005_rich_blue_blade.sql`, `drizzle/meta/0005_snapshot.json`
- Validations, Context & Services: `src/validations/factory.ts`, `src/modules/manufacturing/{factory-context,factory-service}.ts`
- API Routes & CLI: `src/app/api/factory/{_helpers.ts,employees/route.ts,departments/route.ts,approvals/route.ts,settings/route.ts,profile/route.ts}`, `scripts/factory/provision-factory-owner.ts`
- Portal UI & Pages: `src/components/factory/FactoryShell.tsx`, `src/app/factory/{activity/page,approvals/page,approvals/[id]/page,departments/page,employees/page,employees/[id]/page,profile/page,roles/page,settings/page}.tsx`
- Tests & Docs: `tests/unit/factory-portal.test.ts`, `tests/integration/database/factory-portal.test.ts`, `docs/architecture/{FACTORY_PORTAL_ARCHITECTURE,APPROVAL_ARCHITECTURE}.md`, `docs/operations/FACTORY_OWNER_GUIDE.md`, `docs/phase-reports/PHASE_07_REPORT.md`

## 5. Files Modified

- `src/server/auth/constants.ts`, `src/config/navigation.ts`, `src/server/db/schema/index.ts`, `src/app/factory/page.tsx`, `docs/ai-context/{CURRENT_PROJECT_STATE,NEXT_TASK}.md`, `docs/planning/PHASE_ROADMAP.md`

## 6. Dependencies Added

- None.

## 7. Database Changes

- Added 6 tables in `manufacturing` schema (`drizzle/0005_rich_blue_blade.sql`).
- Live migration execution (`npm run db:migrate`): **BLOCKED** (local PostgreSQL not installed).

## 8. API Changes

- Added 5 authenticated `/api/factory/*` mutation endpoints (`employees`, `departments`, `approvals`, `settings`, `profile`) protected by `requireFactoryContext(permission)`.

## 9. Business Rules Implemented

- `generateNextEmployeeCode` uses `SELECT ... FOR UPDATE` on `factory_profiles.next_employee_seq` for concurrency-safe unique codes.
- `wouldCreateReportingCycle` + DB check constraint prevent self-reporting and circular reporting hierarchies.
- Final active `factory_owner` cannot be suspended or offboarded (`updateEmployeeStatus`).
- Departments with active employees cannot be archived (`updateFactoryDepartment`).
- `decideApprovalRequest` enforces allowlisted transitions, independent review policy (no self-approval), and optimistic concurrency (`expectedVersion`).

## 10. Security Measures

- Every `/factory/*` page and `/api/factory/*` endpoint enforces active user + active `packntry_internal` membership + active employee status + granular `factory.*` permission.
- Factory roles cannot receive `platform.*` permissions.
- Suspending a factory employee updates only their factory `organization_memberships` row without affecting unrelated customer/SaaS memberships.

## 11. Tests Executed

- `tests/unit/factory-portal.test.ts` (5 tests) — **PASS**
- All prior unit, component & route tests — **PASS** (9 files, 42/42 tests)
- `npm run db:check` (6 migrations verified) — **PASS**
- Live `next start` unauthenticated `POST /api/factory/departments` & `/api/factory/approvals` (empty body `{}`) — **PASS** (`400` validation rejection before DB access)
- `npm run test:db` (`factory-portal.test.ts` & prior DB suites) — **BLOCKED** (`TEST_DATABASE_URL` not configured)
- Browser screenshots / live authenticated `/factory/*` E2E — **NOT RUN**

## 12. Actual Test Results

- Vitest unit, component & route suite: **PASS** — 9 test files, 42/42 tests passed in `10.03s` (exit code `0`).
- `npm run db:check`: **PASS** — 6 Drizzle migrations verified (exit code `0`).
- Live `next start` unauthenticated `/api/factory/*` (empty body `{}`): **PASS** (`400`).
- `npm run test:db`: **BLOCKED** (PostgreSQL not installed).

## 13. Build and Lint Results

- `npm run format:check`: **PASS** (exit code `0`)
- `npm run lint`: **PASS** (exit code `0`; 0 errors, 1 pre-existing warning in `src/lib/auth-client.ts`)
- `npm run typecheck`: **PASS** (exit code `0`)
- `npm run build`: **PASS** (exit code `0`; compiled in `14.3s`, TypeScript `21.0s`, 83/83 pages generated in `7.7s`)

## 14. Known Issues

- Live PostgreSQL execution across Phases 02–07 remains `BLOCKED` until PostgreSQL 17 is installed locally.
- Browser E2E and screenshot verification (`NOT RUN`).

## 15. Unimplemented Requirements

- Live PostgreSQL verification of factory provisioning, employee codes, approvals concurrency, and query counts (`BLOCKED` on local PostgreSQL).

## 16. Technical Debt

- None introduced.

## 17. Risks and Dependencies

- Phase 08 (Product & Master Management) and live factory testing depend on local PostgreSQL setup and owner approval.

## 18. Next Phase Readiness

- **Ready for Phase 08 (Product and Master Management)** for code implementation upon owner approval; live DB verification across Phases 02–07 awaits local PostgreSQL setup.

## 19. Owner Approval Required

- Review and approve Phase 07 (`PHASE_07_REPORT.md`) and authorize Phase 08.
