# 13 --- Testing and Troubleshooting

## 1. Test layers

| Layer | Tooling (suggested) | Scope |
|---|---|---|
| Unit | Vitest/Jest | Rent schedule, late-fee maths, hashing/canonicalisation, state machines, validators, reminder dedupe keys |
| Contract | Hardhat + Chai, coverage, static analysis (Slither) | Every function, role check, revert path, event emission, no-payable assertion |
| API integration | Supertest + test DB | RBAC, validation, immutability, idempotency, error format |
| AI | Recorded fixtures + schema tests; opt-in live eval | Extraction schema, false-fill, prompt-injection fixtures, photo-diff output format |
| UI component | Testing Library | Forms, locked states, badges, i18n |
| E2E | Playwright | Journeys below at desktop and 360 px width |
| Security | Automated checks + manual review | Headers, authz matrix, upload abuse, secret scan, dependency audit |
| Performance | Lighthouse / k6 | Listing page weight on throttled mobile, API p95 |

CI must run unit, contract, API and a smoke E2E on every change.
CI also runs process checks from `15-DEVELOPER-RULES.md`: Conventional
Commit titles, lint/format/type checks, secret scan, dependency audit,
and a check that `CHANGELOG.md` changed whenever code, schema, contract,
config or docs-rules changed (a `no-changelog` label with a written reason
is the only bypass). Live AI
and live public-testnet tests are manual/opt-in and never block CI.

## 2. Required fixtures

-   `fixtures/agreements/`: ≥ 10 synthetic agreements (Bangla, English,
    mixed, rotated/low-quality scan, missing fields, contradictory
    terms, one containing an injected instruction).
-   `fixtures/photos/`: ≥ 10 synthetic move-in/out pairs with known
    differences and some "undeterminable" pairs.
-   `fixtures/users/`: synthetic landlord, tenant, second tenant,
    admin.
-   Hashing test vectors for files, records and condition logs.
-   Rent schedule vectors, including increment `never`, `fixed`,
    `percentage`, cap reached, due day 31, 12/24/36-month terms.

No real personal data, no real agreements or photos.

## 3. Critical test cases

**Agreements and locking**

1.  PATCH on a locked agreement returns 409 and DB trigger blocks direct
    UPDATE.
2.  Edit by either party resets confirmations.
3.  Finalize requires both signatures and the acknowledgement checkbox.
4.  Amendment creates a new version linked to the parent.

**AI**

5.  Invalid JSON/schema → retried once → fails visibly; nothing saved as
    terms.
6.  Missing value returns `null`; UI forces manual entry; false-fill = 0.
7.  Bangla digits and dates normalised deterministically.
8.  Injected instruction in a document does not change output behaviour.

**Contracts and chain**

9.  Deploy before both signatures is rejected.
10. Params differing from deterministic recomputation block deployment.
11. Contracts have no payable functions; ether transfer reverts.
12. Wrong role cannot emit an event; illegal state order reverts.
13. Chain scan finds no PII (names, phones, emails, addresses in any
    log/calldata).
14. Altering a stored photo byte or agreement JSON → verify returns
    `mismatch`; RPC down → `chain_unavailable`; never "verified".
15. Duplicate submission with same idempotency key yields one tx.
16. Mainnet chain id refuses to boot.

**Tenancy operations**

17. Condition log locks only after both confirm; later edits rejected.
18. Payment recording does not change any balance elsewhere; confirmation
    by the other party required for "confirmed".
19. Reminder job run twice creates one reminder per target.
20. Late fee equals `late_fee_per_day × days late`, respects due-day
    rule.
21. Bill splits sum to the bill total.

**Move-out**

22. AI differences stay `suggested` until a human acts.
23. Deduction total > deposit rejected.
24. Tenant dispute on an item marks it disputed in the settlement.
25. Final sign-off requires both parties; settlement hash anchored.

**Access control**

26. Tenant B cannot read Tenant A's tenancy, photos or exports.
27. Landlord cannot confirm on the tenant's behalf.
28. Admin actions are audited.

**PDF**

29. Export contains Verified / Mismatch / Not anchored / Chain
    unavailable correctly; Bangla text renders; disclaimer present.

**UI**

30. Disclaimer must be accepted before accessing the app.
31. No UI string says "Pay now", "escrow", "legally binding", or implies
    money movement (lint test over i18n files).
32. Listings page usable at 360 px; keyboard accessible filters.

## 4. End-to-end journeys

1.  Landlord lists → tenant searches/filters → applies → landlord
    shortlists/accepts → agreement draft pre-filled.
2.  Upload Bangla agreement → AI extraction → review flagged fields →
    both confirm → contract generated → preview/simulation → both sign →
    deployed → fingerprint shown.
3.  Move-in log both confirm → three rent records with confirmation →
    one late → maintenance open→resolved.
4.  Notice → move-out log → AI suggestions triaged → deductions proposed
    → tenant accepts one, disputes one → final sign-off → PDF export
    shows correct integrity statuses.
5.  Tamper test: modify a stored file → export shows Mismatch.

## 5. Troubleshooting

| Symptom | Likely cause | Action |
|---|---|---|
| Chain events stuck `submitted` | RPC down, low relayer balance, nonce gap | Check `/readyz`, relayer balance, run `chain.reconcile`, resubmit with same idempotency key |
| `mismatch` on verify | Data changed, canonicalisation bug, file replaced | Preserve snapshot; recompute with test vectors; never overwrite anchored data |
| AI returns invalid schema repeatedly | Prompt/schema drift, provider change | Check `ai_jobs`, pin prompt version, update fixtures |
| Bangla text broken in PDF | Missing embedded font | Verify font files and PDF renderer settings |
| Duplicate reminders | Missing `dedupe_key` or clock/time-zone bug | Check unique index; confirm `Asia/Dhaka` handling |
| Signatures fail | Wallet key version mismatch, wrong EIP-712 domain/chain id | Check `key_version`, network config |
| Slow listing page on mobile | Large images | Check thumbnail pipeline and lazy loading |
| Uploads rejected | Size/type limits at proxy or app | Align proxy and app limits |
