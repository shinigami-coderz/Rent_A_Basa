# 08 — Event Indexing and Synchronization Interface

## 1. Indexing Strategy and Architecture (Decision D27 Candidate)

To reflect on-chain state transitions in the Rent_A_Basa web UI without forcing users to poll the blockchain directly, the Next.js backend operates an event listener and synchronization service.

### Decision D27: Lightweight Custom Indexer vs. External Graph Protocol
- **Chosen Architecture (Recommended)**: **Node.js/TypeScript Event Poller with PostgreSQL Cursor**.
  - A lightweight worker in the Next.js backend polls the JSON-RPC provider (`eth_getLogs`) every $N$ seconds.
  - The latest processed block number is committed transactionally to `chain_sync_state` in PostgreSQL.
  - Reorg-safe: Queries blocks with a 2-block confirmation delay.
- **Considered and Rejected (The Graph / Subgraph)**: Unnecessary operational overhead for a 3-contract system with modest event volume on a testnet.

---

## 2. On-Chain Events Specification

The smart contracts emit strongly-typed, indexed events for every state modification:

### 2.1. `AgreementRecord` Events
```solidity
event AgreementCreated(
    bytes32 indexed agreementId,
    address indexed landlord,
    address indexed tenant,
    bytes32 agreementHash
);

event AgreementPartySigned(
    bytes32 indexed agreementId,
    address indexed party
);

event AgreementFullySigned(
    bytes32 indexed agreementId,
    uint64 signedAt
);

event AgreementActivated(
    bytes32 indexed agreementId,
    uint64 activatedAt
);

event AgreementEnded(
    bytes32 indexed agreementId,
    uint64 endedAt
);

event AgreementTerminated(
    bytes32 indexed agreementId,
    uint64 terminatedAt
);
```

### 2.2. `PaymentRecord` Events
```solidity
event PaymentRecorded(
    bytes32 indexed paymentId,
    bytes32 indexed agreementId,
    uint8 recordType,
    uint256 amountBdt,
    address indexed payer,
    address payee
);

event PaymentConfirmed(
    bytes32 indexed paymentId,
    address indexed confirmedBy,
    uint64 confirmedAt
);

event PaymentDisputed(
    bytes32 indexed paymentId,
    address indexed disputedBy,
    bytes32 reasonHash,
    uint64 disputedAt
);
```

### 2.3. `TenancyReview` Events
```solidity
event ReviewSubmitted(
    bytes32 indexed reviewId,
    bytes32 indexed agreementId,
    address indexed reviewer,
    address indexed targetParty,
    uint8 rating,
    bytes32 contentHash
);

event ReviewRevoked(
    bytes32 indexed reviewId,
    bytes32 indexed agreementId,
    bytes32 reasonHash,
    uint64 revokedAt
);
```

---

## 3. Block Reorganizations and Confirmation Handling

On public testnets like Sepolia, short reorgs (1 to 2 blocks) occur regularly. Direct optimistic updates can lead to dirty database states.

### 3.1. Confirmation Buffer
- The indexer processes events only up to `currentBlock - CONFIRMATION_DEPTH`.
- On Ethereum Sepolia: `CONFIRMATION_DEPTH = 3 blocks` (~36 seconds).
- On Hardhat Local: `CONFIRMATION_DEPTH = 1 block`.

### 3.2. Idempotent Ingestion Pattern
Every event processor writes to PostgreSQL using idempotent `ON CONFLICT` semantics:

```sql
INSERT INTO agreement_chain_events (
    event_id,
    agreement_id,
    event_name,
    block_number,
    tx_hash,
    emitted_at,
    payload
) VALUES (
    $1, $2, $3, $4, $5, $6, $7
) ON CONFLICT (tx_hash, event_id) DO NOTHING;
```

---

## 4. UI Status Verification Interface

To prevent presenting unverified claims as facts (Hard Rule 9), the backend computes an explicit verification status for every entity displayed in the UI:

```typescript
export type ChainVerificationStatus =
  | "verified"           // On-chain event confirmed and hash matches DB
  | "mismatch"           // On-chain hash does NOT match off-chain canonical record!
  | "pending_confirmation"// Mined in block, awaiting required confirmation depth
  | "not_anchored"       // Still in off-chain draft, no on-chain tx yet
  | "chain_unavailable"; // Testnet RPC unreachable or timed out
```

### UI Badge Mapping
- `verified` -> Green badge with verified shield icon (`✓ Blockchain Verified`).
- `pending_confirmation` -> Amber pulsing badge (`Processing on Sepolia...`).
- `mismatch` -> Red warning banner (`CRITICAL: Cryptographic Mismatch Detected`).
- `not_anchored` -> Neutral gray badge (`Off-chain Draft`).
- `chain_unavailable` -> Muted badge (`Status verification offline`).

---

## 5. Shared Interface Contract

The Next.js backend and Hardhat project share the following type contracts exported to `src/types/blockchain.ts`:

```typescript
export interface ChainSyncCursor {
  chainId: number;
  contractAddress: string;
  lastProcessedBlock: number;
  updatedAt: string;
}

export interface ChainTransactionResult {
  txHash: string;
  blockNumber: number;
  gasUsed: string;
  status: "success" | "reverted";
}
```

---

## Open Questions / Needs Verification

- **OQ-EI-01**: Should WebSocket event subscriptions (`eth_subscribe`) be utilized instead of polling (`eth_getLogs`)? *(Polling is more resilient to dropped RPC socket connections on public testnets)*.
- **OQ-EI-02**: Determining maximum block range per `eth_getLogs` call allowed by public Sepolia RPCs (e.g., maximum 500 blocks per request).

---

## Needs Human Review

- Review the 5-state UI verification model (`verified | mismatch | pending_confirmation | not_anchored | chain_unavailable`) to ensure complete compliance with Hard Rule 9.
