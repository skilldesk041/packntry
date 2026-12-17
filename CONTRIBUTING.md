# Contributing to Packntry

All contributions must follow [PACKNTRY_MASTER_BLUEPRINT.md](./PACKNTRY_MASTER_BLUEPRINT.md) and the active phase scope.

## Branching & Commit Conventions

- `main`: Protected integration branch.
- `phase/XX-short-name` or `feat/...`, `fix/...`, `docs/...`: Working branches.
- Use clear imperative commit messages (e.g., `feat(foundation): add portal route boundaries`).
- Never force-push or rewrite shared Git history.

## Code Quality & Zero Dummy Policy

- TypeScript `strict` mode is mandatory; avoid `any`.
- Never commit `.env`, `.env.local`, credentials, or database dumps.
- Never add fake business records, fabricated metrics, or non-functional UI controls presented as working features.
- Business logic must reside in `src/modules/` or `src/server/`, never inside React components.

## Pre-Commit Verification

Run all checks before opening a pull request:

```bash
npm run format:check
npm run lint
npm run typecheck
npm run test
npm run build
```
