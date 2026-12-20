<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

---

## Packntry AI Coding Agent Instructions

Before making any code or documentation changes, every AI coding agent MUST read:

1. `PACKNTRY_MASTER_BLUEPRINT.md` — authoritative project vision, domain isolation, and 18-phase roadmap.
2. `docs/ai-context/AI_WORKING_RULES.md` — permanent development rules and Zero Dummy Policy.
3. `docs/ai-context/CURRENT_PROJECT_STATE.md` — verified current implementation state.
4. `docs/ai-context/NEXT_TASK.md` — approved next phase and prerequisites.
5. Applicable previous phase reports under `docs/phase-reports/`.

**Strict Rules:**

- Work on only one approved phase at a time. Never start future phases automatically.
- Enforce strict separation between Manufacturing/Commerce and Mera Vyapar SaaS data.
- Never fabricate business data, API responses, or test results.
- Generate `docs/phase-reports/PHASE_XX_REPORT.md` using the 19-section template and stop for owner approval.
- Before pushing any Packntry code to GitHub, the coding agent must execute the complete mandatory pre-push quality gate against the exact outgoing code. All required formatting, lint, type checking, database migration, automated testing, security and production build checks must pass. If any mandatory check fails, is blocked or is not executed, the agent must not push. Fix the root cause, rerun the complete verification and proceed only after genuine success. Never bypass Git hooks or weaken CI requirements.

### Mandatory Permanent Engineering Rules

- Every future development task must follow `docs/DEVELOPMENT_QUALITY_CHECKLIST.md`.
- Inspect existing implementation before making changes.
- Never overwrite unrelated local changes.
- Never declare a phase complete with failing mandatory checks.
- Never commit known broken code.
- Never push code before the complete quality gate (`npm run quality:check`) passes.
- Never bypass Git hooks using `--no-verify`.
- Never disable TypeScript, ESLint, or test validations to hide failures.
- Never remove tests simply because they fail.
- Never expose secrets or production credentials.
- Never introduce unnecessary dependencies or infrastructure costs.
- Always run regression checks after modifying shared modules.
- Always report actual validation results.
- If any validation fails, fix the root cause and rerun the quality gate.
- If a check cannot run, report the blocker and do not declare the task complete.
- Do not start the next development phase until the current phase satisfies its acceptance criteria.
