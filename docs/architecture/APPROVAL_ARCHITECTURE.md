# Approval Workflow Architecture

## Tables

- `manufacturing.approval_policies` — Per-organization `request_type` policy (`required_permission`, `require_independent_review`).
- `manufacturing.approval_requests` — Concurrency-safe (`version` column) request lifecycle (`draft | pending | approved | rejected | cancelled`).
- `manufacturing.approval_decisions` — Immutable decision audit trail.

## Rules

- Self-approval is blocked when `require_independent_review = true`.
- Optimistic concurrency (`expectedVersion`) prevents duplicate concurrent approvals.
- Future modules (Phases 08–15) register validated approval handlers against this shared foundation.
