# 06 --- API and Background Jobs

(The equivalent of the "workflows" document.) REST + JSON under `/api/v1`.
All routes require validation (schema), authentication (except public
listing reads) and RBAC/ownership checks. Use consistent error format
`{error:{code,message,details}}`. List endpoints are paginated.

## 1. Endpoint groups

| Group | Endpoints (summary) | Notes |
|---|---|---|
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `POST /auth/verify-email`, `POST /auth/resend-verification`, `POST /auth/verify-nid`, `GET /auth/verification-status`, `POST /me/disclaimer-accept` | Rate-limited; disclaimer gate; mandatory email verification gate |
| Profile | `GET/PATCH /me`, `GET /users/:id/public` | Public view omits phone/email/NID details |
| Listings | `GET /listings` (filters: q, area, rent_min, rent_max, type, beds, baths, amenities, available_from, verified, sort, page), `GET /listings/:id`, `POST/PATCH/DELETE /listings`, `POST /listings/:id/photos` | Mirrors Listings mockup filters; **creation requires NID-verified landlord** |
| Saved | `PUT/DELETE /listings/:id/save`, `GET /me/saved` | |
| Applications | `POST /listings/:id/apply`, `GET /listings/:id/applications` (owner), `PATCH /applications/:id` (shortlist/accept/decline/withdraw) | **Applying requires NID-verified tenant**; Accept can create agreement draft |
| Agreements | `POST /agreements`, `GET/PATCH /agreements/:id` (draft only), `POST /agreements/:id/extract` (upload), `POST /agreements/:id/confirm-terms`, `POST /agreements/:id/conditions`, `POST /agreements/:id/lock` (after both sign) | **Creation & signing require both landlord and tenant to be NID-verified**; PATCH on locked → 409 |
| Contracts | `POST /agreements/:id/contract` (generate), `GET /contracts/:id` (preview, explanation, checks, simulation), `POST /contracts/:id/simulate`, `POST /contracts/:id/sign` | Deploy only after both sign |
| Chain | `GET /chain/events?subject=`, `GET /verify/:subjectType/:id` | Verification recomputes hashes |
| Tenancies | `GET /tenancies`, `GET /tenancies/:id`, `POST /tenancies/:id/notice` | |
| Condition logs | `POST /tenancies/:id/condition-logs`, `POST /rooms/:id/photos`, `PUT /rooms/:id/items`, `POST /rooms/:id/sign`, `POST /condition-logs/:id/confirm` | Lock on both confirmations |
| Payments | `GET /tenancies/:id/payments`, `POST /payments/:id/record`, `POST /payments/:id/confirm`, `POST /payments/:id/dispute` | **Record only; no money movement** |
| Bills | `POST /tenancies/:id/bills`, `PUT /bills/:id/splits`, `POST /splits/:id/record` | |
| Maintenance | `POST /tenancies/:id/maintenance`, `PATCH /maintenance/:id/status`, `POST /maintenance/:id/comments` | |
| Move-out | `POST /tenancies/:id/moveout`, `POST /moveout/:id/compare` (AI), `PATCH /diffs/:id` | |
| Deductions | `POST /tenancies/:id/deductions`, `PUT /deductions/:id/items`, `POST /deductions/:id/propose`, `POST /items/:id/respond`, `POST /deductions/:id/sign` | Total ≤ deposit |
| Export | `POST /tenancies/:id/export`, `GET /exports/:id` | PDF with integrity status |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `GET/PUT /me/notification-settings` | |
| Community (Phase 8) | `GET /communities/:id`, `GET/POST /channels/:id/messages`, `GET/POST /communities/:id/notices` (admin post); add message/notice report + admin removal | Peer reviews and mediation resources need D14 |
| Admin | `GET /admin/users`, `GET /admin/verifications`, `POST /admin/verifications/:id/review`, `PATCH /admin/verification/:id`, `PATCH /admin/listings/:id/verify`, `CRUD /admin/templates`, `GET /admin/audit`, `GET /admin/ai-jobs` | Includes NID moderation queue |

Idempotency: state-changing POSTs for payments, signatures and chain
actions accept an `Idempotency-Key` header.

## 2. Background jobs (node-cron + DB queue)

| Job | Schedule | Behaviour |
|---|---|---|
| `reminders.scan` | Daily early morning `Asia/Dhaka` (configurable) | Create reminders for rent due, overdue, renewal (e.g. N days before end), notice deadlines, pending signatures; insert using `dedupe_key = kind+tenancy+target_date+user` |
| `notifications.dispatch` | Every minute | Send queued emails/in-app items; bounded retries with backoff; failures stored |
| `payments.status` | Daily | Mark upcoming → overdue after due day + grace; compute late fee per agreement rule |
| `chain.submit` | Every 30 s | Submit queued chain events, confirm receipts, bounded retry, mark failed |
| `chain.reconcile` | Hourly | Re-check submitted-but-unconfirmed txs; alert on stuck |
| `exports.render` | On demand | Generate PDF, store, notify |
| `ai.queue` | On demand | Run extraction/comparison with timeouts and retries |
| `files.cleanup` | Daily | Remove orphan uploads older than N days (never delete anchored files) |
| `rent_increment.apply` | Daily | Recompute scheduled rent per agreement rule for future payment rows; never alter past rows |

Jobs must be safe to run twice concurrently (row locking
`FOR UPDATE SKIP LOCKED`).

## 3. Reminder rules (defaults, configurable)

-   Rent: 3 days before due, on due day, 1 day after if unrecorded.
-   Renewal: 60 and 30 days before end date. Notice: 7 days before the
    last day to give notice (derived from agreement notice period).
-   Pending signature/confirmation: after 24 h and 72 h.
-   One reminder per target date and channel; later reminders for the
    same target date require an explicit escalation rule.

## 4. Rent schedule generation

Given start date, duration, rent, due day and increment rule
(`never` / `fixed` / `percentage`, `repeat_months`, `first_on`, `cap`),
generate all payment rows deterministically (pure function, unit-tested).
Example from the mockup: 28,000 → 29,500 on 1 Nov 2027, then +1,500
every 12 months. Percentage rounding rule is an **OWNER DECISION**
(default: round to nearest taka, applied after cap check).
Document edge cases: due day 31 in short months, increase date
mid-period, cap reached, duration not divisible by repeat interval.
