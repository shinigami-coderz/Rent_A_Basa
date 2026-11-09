---
name: contract-template-review
description: Use when creating or changing a Solidity template or its parameter schema, hashing code, or signing flow in Rent_A_Basa. Runs the safety checklist for record-only, no-PII contracts.
---

# Contract template review

## Goal
Make sure every template is a record-only witness: safe, tested and free
of personal data.

## Checklist (all must pass)
1. **No value handling**: no `payable`, `receive`, `fallback` accepting
   ether, no tokens, no `selfdestruct`, no `delegatecall`, no proxy.
2. **No PII**: only `bytes32`, enums, integers, timestamps, addresses.
   No `string` parameters or events carrying user data.
3. **Access control**: each function restricted to the correct party;
   state order enforced; custom errors; event per state change.
4. **Compiler** pinned; warnings are errors.
5. **Tests**: every function and revert path; assertion that ether
   transfers revert; ≥ 90% line coverage (`contracts:coverage`).
6. **Static analysis** (e.g. Slither) run; no unresolved high/medium.
7. **Schema**: `contracts/schemas/<template>.json` has hard bounds
   (notice days, duration, due day, rent increment fields) and matches
   the Solidity parameters one-to-one.
8. **Deterministic cross-check** exists: params recomputed from confirmed
   terms by code and compared to AI-mapped params.
9. **Hashing** vectors in `docs/hashing.md` updated and tested if the
   canonicalisation or preimage changed.
10. **Versioning**: changed bytecode/ABI → new template version; record
    in `contract_templates`; never touch deployed instances.
11. **Simulation** scenarios still pass: missed rent, early move-out,
    rent increment date, disputed deduction.

## Output
A short review in `docs/contract-reviews/<template>-<version>.md` with
each item Pass/Fail and evidence. Any Fail blocks approval; ask the owner
before marking a template `approved`.
