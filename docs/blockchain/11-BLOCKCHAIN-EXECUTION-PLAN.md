# 11 — Blockchain Execution Plan

## 1. Overview and Phasing Strategy

This execution plan outlines the phased implementation of the on-chain blockchain backend for Rent_A_Basa. Work is partitioned into small, testable milestones. 

In adherence with platform developer rules (`docs/15-DEVELOPER-RULES.md` and `AGENTS.md`), no phase is marked complete unless **every exit criterion is demonstrably satisfied**.

```mermaid
flowchart TD
    P1["Phase BC-1: Hardhat Workspace & Scaffolding"] --> P2["Phase BC-2: Agreement Contract"]
    P2 --> P3["Phase BC-3: Payment Record Contract"]
    P3 --> P4["Phase BC-4: Review Contract"]
    P4 --> P5["Phase BC-5: Relayer, EIP-712 & Deployment to Sepolia"]
    P5 --> P6["Phase BC-6: Next.js Sync & Integration Verification"]
```

---

## 2. Phase Breakdown

### Phase BC-1: Hardhat Workspace and Environment Setup
- **Scope**: Initialize isolated Hardhat workspace, configure TypeScript, install pinned dependencies (`@nomicfoundation/hardhat-toolbox`, OpenZeppelin v5), setup `hardhat.config.ts`, and establish CI linting.
- **Deliverables**:
  - `contracts/package.json`, `hardhat.config.ts`, `tsconfig.json`.
  - `.env.example` with testnet placeholders.
  - Runtime chain-id validator rejecting mainnet execution.
  - Automated export script copying artifacts to Next.js.
- **Exit Criteria**:
  - `npx hardhat compile` succeeds with 0 warnings.
  - Mainnet rejection tests pass.
  - CI workflow triggers and runs clean.
- **Human Review Required**: Verify no private keys are committed and compiler settings match specification.

---

### Phase BC-2: Agreement Contract Implementation
- **Scope**: Implement `AgreementRecord.sol` and interfaces. Enforce lifecycle state machine (`Draft` -> `Signed` -> `Active` -> `Ended` / `Terminated` / `Disputed`).
- **Deliverables**:
  - `AgreementRecord.sol`, `IAgreementRecord.sol`, `Errors.sol`.
  - TypeScript test suite covering full state-machine matrix and event emissions.
  - Canonical RFC 8785 JSON test vectors proving hash agreement between TypeScript and Solidity.
- **Exit Criteria**:
  - 100% test line coverage on `AgreementRecord.sol`.
  - Dual signature verification tested and validated.
  - Zero PII stored in contract storage.
- **Human Review Required**: Review state transition rules and access control checks.

---

### Phase BC-3: Payment Record Contract Implementation
- **Scope**: Implement `PaymentRecord.sol` for recording off-chain rent, deposit, and refund receipts with counterparty confirmation workflows.
- **Deliverables**:
  - `PaymentRecord.sol`, `IPaymentRecord.sol`.
  - Unit tests validating idempotency, period uniqueness, and confirmation logic.
  - Gas profiling benchmarks for `recordPayment` and `confirmPayment`.
- **Exit Criteria**:
  - Zero `payable` or fund-holding functions exist.
  - Double-recording prevention verified through fuzz tests.
  - Reentrancy guards and access control verified.
- **Human Review Required**: Review duplicate protection and confirmation timeout policies.

---

### Phase BC-4: Review Contract Implementation
- **Scope**: Implement `TenancyReview.sol` with strict linkage to concluded agreements and hybrid hash architecture.
- **Deliverables**:
  - `TenancyReview.sol`, `ITenancyReview.sol`.
  - Unit tests verifying that only concluded tenancies can be reviewed.
  - Administrative revocation tests with event logging.
- **Exit Criteria**:
  - Rating boundaries ($1 \le rating \le 5$) strictly enforced.
  - Prevent duplicate reviews for the same tenancy.
  - Slither static analysis runs with 0 high/medium warnings.
- **Human Review Required**: Review defamation mitigation and legal compliance checks.

---

### Phase BC-5: Relayer, EIP-712 Signing, and Testnet Deployment
- **Scope**: Write Hardhat Ignition deployment modules and configure EIP-712 meta-transaction execution via the platform relayer. Deploy contracts to Ethereum Sepolia.
- **Deliverables**:
  - `ignition/modules/RentABasaModule.ts`.
  - EIP-712 signing scripts and typed data definitions.
  - Deployed contract addresses published and verified on Sepolia Etherscan.
- **Exit Criteria**:
  - Contracts successfully deployed and verified on Sepolia.
  - EIP-712 signature verification passes on-chain.
  - Verified addresses and ABIs exported to Next.js project.
- **Human Review Required**: Inspect verified contract source code on Sepolia Etherscan.

---

### Phase BC-6: Integration Verification and Audit
- **Scope**: End-to-end integration verification between Next.js event indexer and deployed Sepolia contracts.
- **Deliverables**:
  - End-to-end integration test report.
  - Slither and Aderyn static audit reports.
  - Updated phase report and changelog entries.
- **Exit Criteria**:
  - Full tenancy lifecycle (Agreement -> Rent Payment -> Conclusion -> Review) successfully executed on Sepolia and reflected in PostgreSQL.
  - Verification badge states (`verified | pending_confirmation | not_anchored`) fully tested.
- **Human Review Required**: Final sign-off by project owner and course supervisor.

---

## 3. Mandatory Phase Report Template

At the conclusion of each blockchain implementation phase, the coding agent must output the following report:

```text
PHASE: [Phase Identifier, e.g. Phase BC-1]
STATUS: [Complete / Blocked / Needs owner input]
DISCOVERIES: [Any unexpected behavior, gas variations, or testnet RPC issues]
FILES CREATED/UPDATED: [List of file links]
COMMANDS EXECUTED: [List of exact shell commands run]
TESTS: [Passed / Failed / Not run - with coverage %]
RISKS / BLOCKERS: [Known vulnerabilities or external testnet dependencies]
OWNER ACTION REQUIRED: [Decisions or wallet funding needed]
NEXT PHASE: [Next phase identifier]
```

---

## Open Questions / Needs Verification

- **OQ-EP-01**: Acquisition and distribution of Sepolia faucet ETH for the designated platform relayer wallet prior to Phase BC-5.

---

## Needs Human Review

- Review the phase breakdown and sequencing with the SDP-4 course schedule to ensure milestones align with academic evaluation checkpoints.
