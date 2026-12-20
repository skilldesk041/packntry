# PacknTry Incident Response Playbook

## 1. Severity Levels

- **SEV-1 (Critical)**: Production outage, database unavailability, authentication bypass, or payment/ledger corruption.
- **SEV-2 (High)**: Portal feature failure, webhook processing failure, or inventory reservation mismatch.
- **SEV-3 (Medium/Low)**: Non-blocking UI issue or degraded background notification.

## 2. Immediate Triage

1. Check `/api/health` and `/su/system-health` for database, auth, and storage status.
2. Inspect structured server logs (`src/server/logger.ts`) using request correlation IDs. Never log passwords, session tokens, OTPs, or Razorpay secrets.
3. For payment/webhook incidents: verify `RAZORPAY_WEBHOOK_SECRET` and inspect `payment_transactions` idempotency keys.
4. For inventory discrepancies: run inventory ledger reconciliation without silently mutating stock balances.
5. For accounting discrepancies: post authorized reversal journal entries (`reverseJournalEntry`); never delete or edit posted `journal_entries`.

## 3. Recovery & Post-Mortem

- Restore from backup (`npm run db:restore:test` in isolated DB first) if data corruption occurs.
- Document root cause, blast radius, and regression test additions before closing the incident.
