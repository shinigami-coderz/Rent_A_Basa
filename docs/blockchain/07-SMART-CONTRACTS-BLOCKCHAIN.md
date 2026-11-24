# 07 --- Smart Contracts and Blockchain

> [!NOTE]
> **Extended Documentation Suite Available**:
> This document represents the initial smart contract concepts from the proposal stage. For the full, production-grade blockchain backend technical specification—strictly scoped to **Agreement**, **Payment record**, and **Review** using **Hardhat**—refer to the dedicated documentation suite in this folder:
> - [README.md](README.md) — Scope, purpose, and reading order
> - [01-OVERVIEW-AND-BOUNDARY.md](01-OVERVIEW-AND-BOUNDARY.md) — System boundaries and field-by-field storage matrix
> - [02-HARDHAT-PROJECT-SETUP.md](02-HARDHAT-PROJECT-SETUP.md) — Hardhat v2, TypeScript, and Ignition configuration
> - [03-AGREEMENT-CONTRACT.md](03-AGREEMENT-CONTRACT.md) — Agreement contract data model and state machine
> - [04-PAYMENT-RECORD-CONTRACT.md](04-PAYMENT-RECORD-CONTRACT.md) — Payment and deposit recording and confirmation
> - [05-REVIEW-CONTRACT.md](05-REVIEW-CONTRACT.md) — Tenancy-linked reviews and defamation mitigations
> - [06-WALLET-SIGNING-AND-TX-FLOW.md](06-WALLET-SIGNING-AND-TX-FLOW.md) — EIP-712 signing, transaction lifecycle, and gas relayer
> - [07-DEPLOYMENT-AND-NETWORKS.md](07-DEPLOYMENT-AND-NETWORKS.md) — Ethereum Sepolia and local node deployment
> - [08-EVENT-INDEXING-AND-SYNC-INTERFACE.md](08-EVENT-INDEXING-AND-SYNC-INTERFACE.md) — Event indexing and Next.js interface
> - [09-SECURITY-AND-THREAT-MODEL.md](09-SECURITY-AND-THREAT-MODEL.md) — Threat model and audit checklist
> - [10-TESTING-WITH-HARDHAT.md](10-TESTING-WITH-HARDHAT.md) — Hardhat testing standards, coverage, and gas limits
> - [11-BLOCKCHAIN-EXECUTION-PLAN.md](11-BLOCKCHAIN-EXECUTION-PLAN.md) — Phased build plan and exit criteria

## 1. Principles

-   The chain is an **independent, tamper-evident witness**, not a payment
    system. Contracts **record** rent/deposit status; they never accept,
    hold or send value. No `payable` functions, no token logic, no
    `receive`/`fallback` that accepts ether.
-   Data on a chain is permanent and public by default: store the minimum.
-   Development and demo: EVM test network **or** private permissioned
    chain. Mainnet and real funds are forbidden without prior legal and
    regulatory review (owner decision recorded in writing).
-   **OWNER DECISION**: which network (local Hardhat node for dev; a
    public testnet or a private chain for demo). Verify the chosen
    network's current status, faucet and RPC terms before use; do not
    assume testnets stay available.

## 2. What goes on-chain / off-chain

| On-chain | Off-chain (DB / object storage) |
|---|---|
| Agreement terms hash | Names, phones, emails, addresses |
| Party confirmations (signatures by pseudonymous wallets) | Photos and documents (hash only on-chain) |
| Rent status events (period id, status code, amount commitment optional) | Chat, comments, free-text notes |
| Deposit status events | Identity documents |
| Deduction decisions (item hash, response code) | AI outputs |
| Final settlement hash and sign-off | Payment receipts (hash only) |

Never write free text, names, addresses, phone numbers, emails or
photo content. Use `bytes32` hashes, small enums and integers.

## 3. Templates (maintained by the dev team)

1.  **FixedTermTenancy** — stores agreement hash, start/end timestamps,
    parties (wallet addresses), notice-period days, signatures; state:
    `Proposed → Active → Terminated/Completed`.
2.  **DepositTracking** — records deposit status events
    (`Declared`, `Received`, `DeductionsProposed`, `ItemResponded`,
    `Settled`) with hashes; enforces who may emit each event (landlord
    vs tenant) and valid state order.
3.  **RentSchedule** — stores schedule commitment hash and per-period
    status (`Recorded`, `ConfirmedByLandlord`, `Late`, `Disputed`);
    supports the increment rule through the committed schedule hash and
    parameters (type, amount, repeat months, first-increase timestamp,
    cap) so verification can recompute the expected schedule.

The three may be separate contracts or one factory-deployed bundle per
agreement. Choose the simplest design that meets the criteria; document
in `docs/contracts.md`. Contracts must be immutable (no upgrade proxy)
unless the owner approves otherwise.

### Template parameter schema (example)

```json
{
  "template": "FixedTermTenancy",
  "version": "1.0.0",
  "agreementHash": "0x…32 bytes",
  "landlordWallet": "0x…",
  "tenantWallet": "0x…",
  "startTimestamp": 0,
  "endTimestamp": 0,
  "noticePeriodDays": 60,
  "rentDueDay": 5,
  "rentIncrement": {"type": 0, "amount": 0, "repeatMonths": 0, "firstIncreaseTimestamp": 0, "cap": 0}
}
```

Each template has a JSON Schema in `contracts/schemas/` with hard bounds
(e.g. noticePeriodDays 0–365, duration ≤ 120 months, due day 1–28 or the
decided rule). The AI output must pass it exactly.

## 4. Pipeline before deployment

1.  Parties configure terms directly online through structured web forms (Decision D29; zero AI).
2.  **Deterministic validation**: params validated against template JSON schema; any bounds violation blocks signing.
3.  Schema validation.
4.  Static analysis on the template source (e.g. Slither) and compile
    warnings = errors. Templates themselves are audited once per
    version; per-instance checks run params through the audited template.
5.  Automated tests with the instance params (Hardhat) including the
    simulation scenarios.
6.  Plain-language preview + simulation shown to both parties.
7.  Both parties sign (wallet signatures via platform-managed wallets).
8.  Deploy; store address, tx, block, network in `contract_instances`.

Nothing is deployed before step 7 completes.

## 5. Simulation

Runs on a forked/local in-memory Hardhat chain against the same bytecode:
scenarios **missed rent payment** (late status after grace), **early
move-out** (notice period check), **rent increment date reached**,
**deduction dispute**. Output shows the events that would be recorded
and a plain-language description. Simulation never touches the real
test/private network.

## 6. Hashing and canonicalisation

-   Files: SHA-256 hex of original bytes (stored in DB; the `bytes32`
    anchored value is the same 32 bytes).
-   Records: canonical JSON (RFC 8785 JCS style: sorted keys, no
    whitespace, UTF-8, numbers normalised, dates ISO-8601 UTC) →
    keccak256. Include `schema_version` in the preimage.
-   Condition log hash: keccak256 over the canonical list of
    `{room, items, [photo sha256 + uploaded_at]}` in fixed order.
-   Domain separation: include an event-type prefix in hashed payloads
    to prevent cross-use of hashes.
-   Publish the canonicalisation spec and test vectors in
    `docs/hashing.md`; verification must be reproducible by a third party
    from the exported PDF/JSON.

## 7. Wallets and signing

-   Platform-managed wallet per user, created at registration or first
    signing. Private key encrypted (AES-256-GCM or KMS-based envelope)
    with a key supplied via environment/secret manager; support key
    rotation (`key_version`).
-   Signing is a deliberate user action ("Sign agreement" button plus
    password re-entry or equivalent). The backend signs an EIP-712 typed
    message containing agreement id, terms hash, role and nonce, then
    submits the transaction from a relayer/funded test account so users
    never need test gas. (Relayer design is an **OWNER DECISION**;
    default: backend relayer account funded on the test/private
    network.)
-   Never log keys, mnemonics or decrypted material. Never return them
    via API.
-   Disclose in the UI that the platform manages signing keys on the
    user's behalf, and that this is a demonstration setup on a test
    network.

## 8. Chain event handling

-   All writes go through `chain_events` with `idempotency_key`
    (e.g. `agreement:{id}:lock`).
-   States `queued → submitted → confirmed | failed`. Retry transient
    errors with exponential backoff (default max 5). After exhaustion,
    mark `failed` and surface to admins and in the user's timeline as
    "Anchoring failed — retrying/needs attention".
-   Wait for a configurable number of confirmations (private chain: 1;
    public testnet: decide with owner).
-   Handle reorgs: re-verify receipts for events younger than the
    confirmation window.
-   Never report "recorded on-chain" until confirmed.

## 9. Verification

`GET /verify/:subjectType/:id` recomputes hashes from current DB/storage
and compares with the chain value, returning one of:
`verified`, `mismatch`, `not_anchored`, `chain_unavailable`. The UI shows
the short fingerprint (e.g. `0x9f3a…c71e`) and status. The PDF export
includes the same status.

## 10. Contract security requirements

-   Solidity version pinned; OpenZeppelin only if needed and pinned.
-   Access control per role; checks-effects-interactions even without
    value; custom errors; events for every state change.
-   Unit tests for every revert path; ≥ 90% line coverage on contracts;
    no known high/medium static-analysis findings unresolved.
-   No `selfdestruct`, no `delegatecall`, no upgradeability unless
    approved.
