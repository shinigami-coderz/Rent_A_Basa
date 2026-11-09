# Smart contract rules (apply when editing `contracts/**`, `apps/api/src/modules/chain|contracts/**`)

Doc: `docs/07-SMART-CONTRACTS-BLOCKCHAIN.md`.

## Solidity

- Pin the compiler version. Warnings are errors.
- Contracts only **record** state. No `payable`, no `receive`/`fallback`
  accepting ether, no token logic, no `selfdestruct`, no `delegatecall`,
  no upgrade proxy unless the owner approves.
- Store only `bytes32` hashes, small enums, integers, timestamps and
  wallet addresses. Never strings containing user data.
- Role-gated functions; valid state order enforced; custom errors;
  an event for every state change.
- Three templates: FixedTermTenancy, DepositTracking, RentSchedule.
  Template changes = new version; deployed instances are never altered.

## Tests and analysis

- Every function and every revert path has a Hardhat test.
- Assert no payable function exists and ether transfers revert.
- Coverage ≥ 90% lines; static analysis (e.g. Slither) with no
  unresolved high/medium findings.
- Simulations (missed rent, early move-out, increment date, disputed
  deduction) run on a local in-memory chain, never on the shared network.

## Off-chain integration

- Hashing: SHA-256 for files, keccak256 of canonical JSON (sorted keys,
  UTF-8, normalised numbers, ISO-8601 UTC, `schema_version` included,
  event-type domain prefix) for records. Publish vectors in
  `docs/hashing.md` and test them.
- Template params: AI output → JSON-schema validation → deterministic
  recomputation from confirmed terms → must match exactly, else block.
- Never deploy before both parties sign.
- Sign EIP-712 typed data with domain (name, version, chain id,
  verifying contract) and a nonce. Relayer submits; users never need gas.
- All writes via `chain_events` with an idempotency key; states
  `queued → submitted → confirmed | failed`; wait for configured
  confirmations; re-check recent receipts for reorgs.
- Wallet keys: encrypted at rest (versioned), never logged or returned.
- Verification returns exactly one of: `verified`, `mismatch`,
  `not_anchored`, `chain_unavailable`.
