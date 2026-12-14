# Blockchain Backend — Rent_A_Basa

## 1. Purpose and Scope

This directory contains the complete technical specification for the **on-chain blockchain backend** of Rent_A_Basa (Course Project SDP-4).

The blockchain serves strictly as an **independent, immutable, tamper-evident witness**. It is neither a payment processor nor an escrow mechanism. In accordance with platform hard rules, the smart contract layer stores **ONLY THREE ENTITIES**:

1. **Agreement** (`AgreementRecord`): Tamper-evident commitment of rental terms, immutable party identities (wallet addresses), notice periods, rent structure commitments, and lifecycle state.
2. **Payment Record** (`PaymentRecord`): Immutable log of recorded off-chain payments (rent, utility, deposit declarations, deposit refunds), multi-party confirmations, and disputed payment flags.
3. **Review** (`TenancyReview`): Verifiable reputation and feedback tied strictly to a legally concluded tenancy, stored as an off-chain content hash with on-chain numeric metrics.

All other application state—user profiles, National ID (NID) data, phone numbers, listing details, move-in/move-out condition photos, deduction checklists, community chats, and audit logs—remains **100% off-chain** in PostgreSQL and ImageKit cloud storage.

---

## 2. Reading Order

Read the blockchain documentation in this exact sequence:

1. [01-OVERVIEW-AND-BOUNDARY.md](01-OVERVIEW-AND-BOUNDARY.md) — What goes on-chain vs. off-chain, field-by-field boundary tables, canonicalization, and hashing.
2. [02-HARDHAT-PROJECT-SETUP.md](02-HARDHAT-PROJECT-SETUP.md) — Hardhat project structure, TypeScript configuration, compiler settings, and dependency policies.
3. [03-AGREEMENT-CONTRACT.md](03-AGREEMENT-CONTRACT.md) — Specification of the Agreement contract, state machines, templates, and functions.
4. [04-PAYMENT-RECORD-CONTRACT.md](04-PAYMENT-RECORD-CONTRACT.md) — Specification of Payment and Deposit recording, confirmations, and idempotency.
5. [05-REVIEW-CONTRACT.md](05-REVIEW-CONTRACT.md) — Tenancy-linked reviews, hash vs. text policy, defamation mitigations, and moderation controls.
6. [06-WALLET-SIGNING-AND-TX-FLOW.md](06-WALLET-SIGNING-AND-TX-FLOW.md) — EIP-712 structured data signing, gas sponsorship / relayer flow, and lifecycle states.
7. [07-DEPLOYMENT-AND-NETWORKS.md](07-DEPLOYMENT-AND-NETWORKS.md) — Test networks (Local Hardhat Node, Ethereum Sepolia), Ignition modules, and contract verification.
8. [08-EVENT-INDEXING-AND-SYNC-INTERFACE.md](08-EVENT-INDEXING-AND-SYNC-INTERFACE.md) — Event listening, block reorganizations, PostgreSQL sync, and frontend status mapping.
9. [09-SECURITY-AND-THREAT-MODEL.md](09-SECURITY-AND-THREAT-MODEL.md) — Attack surfaces, reentrancy, access controls, replay attacks, and static analysis checklist.
10. [10-TESTING-WITH-HARDHAT.md](10-TESTING-WITH-HARDHAT.md) — Hardhat testing standards, coverage targets, gas benchmarks, and CI automation.
11. [11-BLOCKCHAIN-EXECUTION-PLAN.md](11-BLOCKCHAIN-EXECUTION-PLAN.md) — Phase-by-phase implementation plan, deliverables, and mandatory exit criteria.

> [!NOTE]
> This suite extends the preliminary concepts in [`07-SMART-CONTRACTS-BLOCKCHAIN.md`](07-SMART-CONTRACTS-BLOCKCHAIN.md). The original document is preserved for historical proposal traceability.

---

## 3. Hard Rules (Enforced Throughout This Suite)

1. **Zero Fund Movement**: No function may accept, hold, transfer, or escrow ether or ERC-20 tokens. There are no `payable` functions, no token balances, and no withdrawal flows.
2. **Zero PII On-Chain**: No names, telephone numbers, emails, postal addresses, National IDs, or free-text descriptions are stored on-chain. Only pseudonymous `address` types, `bytes32` hashes, numeric amounts (`uint256`), and `uint8` enums are permitted.
3. **Test Networks Only**: Contracts are deployed exclusively to local Hardhat nodes (`chainId: 31337`) or Ethereum Sepolia (`chainId: 11155111`). Contracts and backend relayers must enforce hard runtime checks refusing execution on any public mainnet (`chainId: 1`, `56`, `137`, etc.).
4. **Deterministic Templates**: Smart contracts are written and audited once by core developers. AI services extract data and propose template parameters, but **AI never writes Solidity code**.
5. **Human Confirmation**: Every on-chain transaction requires explicit confirmation and cryptographic authorization by the human parties involved.

---

## Open Questions / Needs Verification

- **OQ-BC-01**: Confirmation from the project owner on whether testnet gas fees will be subsidized via a platform gas relayer (using EIP-712 meta-transactions) or whether users must fund testnet gas from web3 wallets (e.g. MetaMask). _(Addressed as Candidate Decision D20 in `06-WALLET-SIGNING-AND-TX-FLOW.md`)_.

---

## Needs Human Review

- The strict 3-contract scope boundary (Agreement, Payment Record, Review) confirmed with the SDP-4 faculty supervisor and project owner.
