# Backend rules (apply when editing `apps/api/**`, `db/**`)

Docs: `docs/03-ARCHITECTURE.md`, `docs/05-DATABASE.md`,
`docs/06-API-AND-WORKFLOWS.md`.

## Structure

- Modules under `apps/api/src/modules/<name>/` with `routes`,
  `service`, `policy`, `schema` (validation), `repo`. Routes stay thin;
  logic lives in services; authorisation lives in `policy`.
- Validate every request body, query and param with a schema; return
  `{error:{code,message,details}}`.
- Paginate list endpoints.

## Database

- Migrations are forward-only, safe to re-run, tested on a fresh DB.
- `uuid` keys, `timestamptz` UTC, money `numeric(12,2)`, never float.
- Parameterised queries only.
- Locked rows (agreements, confirmed condition logs, settled
  proposals) are protected by DB triggers; `audit_log` is append-only
  (app role has no UPDATE/DELETE).
- Use `dedupe_key` / unique indexes for reminders, notifications and
  chain events; accept `Idempotency-Key` on payment, signature and chain
  endpoints.

## State machines

Implement as explicit transition tables in the service layer (see
`docs/03-ARCHITECTURE.md` §5). Illegal transitions return 409 and are
tested.

## Jobs

- DB-backed queue with `FOR UPDATE SKIP LOCKED`; jobs safe to run twice.
- Bounded retries with exponential backoff; store last error.
- Cron in `Asia/Dhaka`; stored times UTC.

## Auth

- Hash passwords with argon2id or bcrypt at a documented cost.
- Short-lived access tokens, rotating hashed refresh tokens.
- Password re-entry before signing and deduction sign-off.
- RBAC middleware **plus** resource-ownership policy per route.

## Payments

Record-only. A payment row changes status through "recorded" and "other
party confirmed"; nothing triggers external money movement.

## Files

- Compute SHA-256 server-side from original bytes at upload; immutable.
- Validate type by content, enforce size limits, store outside web
  root, serve via short-lived signed URLs after authorisation.
- Never delete or overwrite a file referenced by a chain event.
