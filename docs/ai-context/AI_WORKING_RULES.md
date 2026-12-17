# AI Working Rules

Every AI coding agent working on Packntry must obey:

1. Read `PACKNTRY_MASTER_BLUEPRINT.md`, `CURRENT_PROJECT_STATE.md`, and `NEXT_TASK.md` before editing.
2. Execute only the currently approved phase. Never start future phases automatically.
3. Follow the **Zero Dummy Policy**: no fake customers, orders, metrics, auth, or API responses.
4. Keep business logic out of React components; enforce server-side validation and authorization.
5. Maintain strict isolation between Manufacturing/Commerce and Mera Vyapar SaaS.
6. Verify all commands (`format:check`, `lint`, `typecheck`, `test`, `build`) and never report unexecuted checks as `PASS`.
7. Reuse existing UI components under `src/components/` before creating any new UI primitives.
8. Generate `docs/phase-reports/PHASE_XX_REPORT.md` using the 19-section format and stop for owner approval.
9. Before pushing any Packntry code to GitHub, the coding agent must execute the complete mandatory pre-push quality gate against the exact outgoing code. All required formatting, lint, type checking, database migration, automated testing, security and production build checks must pass. If any mandatory check fails, is blocked or is not executed, the agent must not push. Fix the root cause, rerun the complete verification and proceed only after genuine success. Never bypass Git hooks or weaken CI requirements.
