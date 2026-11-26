# 03 --- Architecture

## 1. Overview

```text
 Browser (React SPA, bn/en)
        |  HTTPS, JWT
        v
 Express API (Node.js) ----------------+-------------------+
   |  |  |  |                          |                   |
   |  |  |  +--> Job runner (node-cron + DB-backed queue)  |
   |  |  |            |  reminders, retries, PDF, chain tx  |
   |  |  v            v                                     v
   |  | PostgreSQL   AI service layer ---> LLM API     Blockchain service
   |  |   (source of    (schemas, guardrails,            (ethers.js, Hardhat
   |  |    truth)        logging)                         contracts, test/
   |  v                                                   private EVM chain)
   | Object storage (S3-compatible / Cloudinary): photos, documents, PDFs
   v
 Email (SMTP) + in-app notifications
```

## 2. Components

| Component | Technology | Responsibility |
|---|---|---|
| Frontend | React, responsive, low-end-mobile friendly | All screens in `09-UI-DESIGN-SPEC.md` |
| Backend | Node.js, Express | REST API, auth, RBAC, validation, orchestration |
| Database | PostgreSQL | Source of truth for all off-chain data and chain-event status |
| File storage | S3-compatible or Cloudinary | Photos, uploaded agreements, receipts, generated PDFs |
| Blockchain | Solidity, Hardhat, ethers.js, EVM test/private chain | Tamper-evident anchors (hashes + events) |
| AI | Gemini or OpenAI (configurable) | Term extraction, photo-difference suggestions, template parameter mapping, plain-language explanations |
| Auth | JWT + RBAC; platform-managed wallets | Sessions, pseudonymous signing, mandatory Email Verification gate, and NID Verification gate |
| Notifications | node-cron, SMTP email, in-app | Reminders and event notices |
| Reporting | Server-side PDF | Dispute timeline |

## 3. Module layout (suggested)

```text
repo/
  apps/
    web/                 # React app
    api/                 # Express app
      src/modules/
        auth/ users/ listings/ requests/ applications/
        agreements/ extraction/ contracts/ chain/
        tenancies/ conditionlogs/ payments/ bills/
        maintenance/ moveout/ deductions/
        reminders/ notifications/ reports/ community/ admin/
      src/shared/ (db, storage, hashing, audit, errors, config)
  contracts/             # Solidity templates, tests, deploy scripts
  ai/                    # prompts, JSON schemas, eval fixtures
  db/migrations/ db/seeds/
  docs/                  # these documents + host-discovery, source-register
  tests/ fixtures/
  docker-compose.yml  .env.example
```

## 4. Key design decisions

1.  **Database is the source of truth; chain is the witness.** The chain
    never stores anything that cannot be re-derived or verified from
    off-chain records.
2.  **Hash-then-anchor.** Compute canonical hashes server-side
    (SHA-256 for files; keccak256 of canonical JSON for records) and
    anchor the hash. See `07-SMART-CONTRACTS-BLOCKCHAIN.md`.
3.  **State machines** for agreements, condition logs, deductions,
    maintenance and chain events. Illegal transitions are rejected in
    the service layer and covered by tests.
4.  **Immutability by design.** Locked agreements and signed logs have no
    update path; amendments are new versions.
5.  **Async everything external.** AI, chain and email calls go through a
    DB-backed job queue with bounded retries and idempotency keys.
6.  **Failure isolation.** AI or chain outage degrades gracefully with
    clear status ("Anchoring pending", "AI unavailable — enter manually").
7.  **Platform-managed wallets.** One wallet per user, private key
    encrypted at rest with a key from the environment/secret manager,
    never logged, never returned by the API. Signing requires an
    explicit in-app confirmation action by the user (re-authentication
    recommended). See security doc.
8.  **No money movement.** No payment-processor SDKs by default.

## 5. Agreement and tenancy state machines

```text
Agreement: draft -> pending_confirmation -> confirmed -> contract_generated
           -> pending_signatures -> locked(active) -> completed | terminated
Condition log: draft -> pending_other_party -> confirmed(locked)
Deduction proposal: draft -> proposed -> tenant_responded -> revised
           -> final_pending_signatures -> settled
Maintenance: open -> in_progress -> resolved (reopen allowed, logged)
Chain event: queued -> submitted -> confirmed | failed(retry n/max)
```

## 6. Integrity model

-   File hash: SHA-256 of original bytes at upload time.
-   Record hash: keccak256 of canonical JSON (sorted keys, normalized
    numbers/dates, no whitespace, explicit schema version).
-   Condition-log hash: hash over the ordered list of photo hashes +
    item data + timestamps.
-   Verification recomputes each hash from current storage/DB and
    compares with the on-chain value.

## 7. Time and money

-   Store timestamps as UTC (`timestamptz`); display in `Asia/Dhaka`.
-   Store money as integer minor units or `numeric(12,2)` in BDT; never
    floats. The mockups use whole taka; confirm paisa handling
    (**OWNER DECISION**, default whole taka with `numeric(12,2)`).
