# 12 --- Coding Agent Execution Plan

## Instructions to the coding agent

You are implementing Rent_A_Basa , the Rental Agreement and Deposit
Tracker described in this documentation.

### Mandatory behavior

1.  Read every document in `docs/` (including `15-DEVELOPER-RULES.md`) (these files), the root README, the
    proposal PDF and all mockups in `reference/` before coding.
2.  Inspect the actual development/hosting environment before choosing
    deployment details. Do not assume a host, domain or existing
    services.
3.  Do not invent legal requirements, government or identity APIs,
    payment gateway APIs, AI model names/limits, or network parameters.
    Verify against current official documentation and record the result
    in `docs/source-register.md`.
4.  The platform must never hold, process or transfer money. Remove any
    UI or API that implies it (e.g. "Pay now").
5.  Never write personal data on-chain. Add the automated scan test early.
6.  Use test or private networks only. Never add mainnet configuration.
7.  AI never generates free-form contract code; it only fills template
    parameters that pass schema validation and deterministic
    cross-checks.
8.  Keep secrets out of source, logs and fixtures. Use synthetic data
    only.
9.  Implement in small phases, test each phase, and report exact files
    changed and commands executed.
10. Do not claim a phase is complete if its exit criteria are not met.
11. Follow `docs/15-DEVELOPER-RULES.md`; log every change in
    `CHANGELOG.md` and record answered decisions in `docs/decisions.md`.
12. Where something is marked **OWNER DECISION**, stop at the interface,
    implement a documented stub or feature flag, and ask. Do not guess.
13. Mockups are references: replicate tokens and layout faithfully;
    don't copy generated runtime scripts into production code.

## Open owner decisions (ask early, in Phase 0)

| #   | Decision                                                                                               | Default if the owner says "your call"                                          |
| --- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| D1  | Hosting target and domain                                                                              | Local Docker Compose only until chosen                                         |
| D2  | Blockchain network (local Hardhat / public testnet / private chain) and relayer funding                | Local Hardhat for dev; private chain for demo                                  |
| D3  | AI provider (Gemini vs OpenAI) and budget                                                              | Adapter with one provider selected after Phase 1 verification                  |
| D4  | "Verified" meaning for users and listings, and the method                                              | Answered by Owner: Two-tier verification — (1) Email Verification required for app access; (2) NID Verification required for listing and renting. NID verified via document upload + admin review queue. |
| D5  | Login method (email only vs phone OTP) and SMS provider                                                | Email + password                                                               |
| D6  | Payment recording methods and whether any gateway is ever integrated                                   | Record-only; no gateway                                                        |
| D7  | Community module timing (it is designed and in scope)                                                  | Build in Phase 8, after the core flow                                          |
| D8  | Paisa support and percentage-rounding rule                                                             | Whole taka stored as `numeric(12,2)`; round to nearest taka                    |
| D9  | Data retention/deletion policy and legal review                                                        | Draft policy; flag for legal review                                            |
| D10 | Object storage choice (S3-compatible vs Cloudinary)                                                    | S3-compatible (MinIO locally)                                                  |
| D11 | Email provider                                                                                         | Mail catcher in dev; provider TBD                                              |
| D12 | Scope of the Sublet/Room types for agreements                                                          | Same agreement form for all types                                              |
| D13 | Landlord applying with tenant requests: who can post tenant requests                                   | Tenants only                                                                   |
| D14 | Community extras named on the design portal: "dispute mediation resources" and "landlord peer reviews" | Not built; only chat and notices                                               |
| D15 | Nav for signed-out users, and where landlords find "List a property" (removed from nav)                | Redirect to sign-in; button on Listings and landlord dashboard                 |
| D16 | Implementation language (the proposal says Node.js and React only)                                     | TypeScript                                                                     |
| D17 | Branch protection settings and the required human reviewer                                             | Protected `main`, owner reviews areas in `15-DEVELOPER-RULES.md` §8            |

## Phase 0 --- Discovery and decisions

Tasks: inspect repo and environment; read all docs; list conflicts and
gaps (e.g. "Pay now", Community extras, "Identity verified"
condition, stale PNG branding/nav, missing "List a property" nav link);
record in `docs/host-discovery.md` and `docs/open-questions.md`; ask the
owner D1–D17.

Exit criteria: decisions recorded or defaults confirmed; no conflicts
unresolved that block Phase 1–2.

## Phase 1 --- Source verification (AI, chain, storage, email)

Tasks: verify AI provider docs/terms and Bangla extraction quality on a
small synthetic sample; verify the chosen chain's current availability
and tooling versions; verify storage/email options; write
`docs/source-register.md`; create the provider adapter interfaces.

Exit criteria: each external dependency has documented provenance,
terms and limits; unknowns marked blocked.

## Phase 2 --- Foundation

Tasks: monorepo skeleton; Docker Compose (Postgres, API, web, Hardhat
node, object store, mail catcher); config loader with validation;
migrations tooling; CI (lint, tests, secret scan); health endpoints;
logging and error handling; design tokens and base components.

Exit criteria: `docker compose up` works from a clean clone; migrations
run on a fresh DB and are safe to re-run; CI green.

## Phase 3 --- Identity and marketplace

Tasks: auth + RBAC + onboarding disclaimer; email verification gate (mandatory for app access);
NID verification workflow and admin review queue (mandatory for listing and renting);
profiles; listings CRUD with photos; search/filter/sort/pagination; saved listings; tenant requests;
applications and shortlisting; Landing, Listings and Profile screens from mockups.

Exit criteria: role-based tests pass; email verification blocks unverified users from protected routes;
NID verification blocks unverified landlords from listing and unverified tenants from renting;
listings screen matches the mockup layout at desktop and 360 px width; uploads validated.

## Phase 4 --- Agreements and AI extraction

Tasks: agreement form (six sections) with autosave and live summary;
rent-schedule pure function and tests; conditions; manual
verification UI; AI extraction with schema validation, confidence
highlights, and fixtures; confirm-terms flow; audit log.

Exit criteria: extraction false-fill rate 0 on fixtures; low-confidence
fields block confirmation; locked agreement cannot be changed via UI,
API or DB.

## Phase 5 --- Smart contracts and chain

Tasks: three templates + schemas + Hardhat tests; hashing library and
test vectors; wallet service; params mapping with deterministic
cross-check; static analysis; plain-language preview; simulation;
two-party signing; deploy; chain event queue with retries; verification
endpoint and `FingerprintTag`.

Exit criteria: contract cannot deploy before both signatures; tests and
static analysis pass; on-chain data scan finds no personal data; tamper
test returns **Mismatch**; relayer outage handled gracefully.

## Phase 6 --- Tenancy operations

Tasks: tenancy creation on lock; move-in condition log with photo
hashing and two-party confirmation and anchoring; rent/utility ledger
with confirmation, late fees and bill-splitting; maintenance tracker;
reminders and notifications (in-app + email); notification templates in
Bangla and English.

Exit criteria: reminders not duplicated on rerun; payment flow is
record-only; condition log locks after both confirm; statuses
consistent with UI.

## Phase 7 --- Move-out and settlement

Tasks: move-out log; AI photo comparison with human triage; deduction
proposal with totals ≤ deposit; tenant per-item responses; revisions;
final sign-off and on-chain settlement record; disputed items
flagged.

Exit criteria: AI suggestions never auto-become deductions; every
change versioned; settlement hash verifiable.

## Phase 8 --- Export, admin and hardening

Tasks: PDF dispute timeline with integrity status and Bangla fonts;
admin consoles (verification, templates, audit, AI jobs); security
review against `11-SECURITY-PRIVACY-COMPLIANCE.md`; load and rate-limit
review; backup/restore drill; user guide, design document, contract
template docs, AI evaluation results; Community module (chat and notices only unless D14 says
otherwise).

Exit criteria: all acceptance criteria in `02-REQUIREMENTS.md` pass;
restore drill passes with integrity still `verified`; owner approves
demo release.

## Agent reporting format

At the end of each phase, report:

```text
PHASE:
STATUS: Complete / Blocked / Needs owner input

DISCOVERIES:
- ...

FILES CREATED/UPDATED:
- ...

COMMANDS EXECUTED:
- ...

TESTS:
- Passed:
- Failed:
- Not run:

RISKS / BLOCKERS:
- ...

OWNER ACTION REQUIRED:
- ...

NEXT PHASE:
- ...
```

Do not claim a phase is complete if its exit criteria are not met.
