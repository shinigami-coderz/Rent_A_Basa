# 06 — Wallet, Signing, and Transaction Flow

## 1. Wallet Interaction Model (Decision D25 Candidate)

Ordinary Bangladeshi tenants and landlords cannot be assumed to possess existing Web3 crypto wallets, browser extensions (MetaMask), or testnet ETH. A pure non-custodial requirement would introduce catastrophic friction. Conversely, a fully centralized custodial model defeats the purpose of an independent blockchain witness.

Rent_A_Basa adopts a **Hybrid Non-Custodial / Platform Relayer Model with EIP-712 Structured Signatures**:

```text
+-----------------------+           +-----------------------+           +-------------------------+
|   End User (Mobile)   |           |  Next.js API Relayer  |           |     Smart Contracts     |
+-----------------------+           +-----------------------+           +-------------------------+
            |                                   |                                    |
            | 1. Authorizes Intent              |                                    |
            |    (EIP-712 Typed Signature)      |                                    |
            |---------------------------------->|                                    |
            |                                   | 2. Validates Schema & DB           |
            |                                   |    Enqueues Job                    |
            |                                   |                                    |
            |                                   | 3. Relayer Signs & Pays Gas        |
            |                                   |----------------------------------->|
            |                                   |                                    | 4. Contract verifies
            |                                   |                                    |    ecrecover(signer)
            |                                   | 5. Transaction Mined (Sepolia)     |    Executes state change
            |                                   |<-----------------------------------|
            | 6. WebSocket / Polling Update     |                                    |
            |<----------------------------------|                                    |
```

### 1.1. User Key Management
- **Primary Method (Platform-Generated Keypair)**: During user registration, a client-side or server-side protected KMS generates a dedicated Ethereum keypair. The public `address` is bound to the user's profile. Private signing keys are held encrypted with user-derived keys (or WebAuthn passkeys).
- **Secondary Fallback (Direct Web3 Provider)**: Advanced users can optionally connect MetaMask / WalletConnect via `window.ethereum` (EIP-1193).

---

## 2. Cryptographic Signing Standard: EIP-712

All authorizations (signing an agreement, confirming a payment, submitting a review) use **EIP-712 Typed Structured Data**. This ensures users see clear, human-readable terms rather than an opaque hex blob.

### 2.1. Domain Separator Definition
```text
EIP712Domain:
  name: "Rent_A_Basa"
  version: "1.0.0"
  chainId: 11155111 (Sepolia) or 31337 (Local Hardhat)
  verifyingContract: <Target Contract Address>
```

### 2.2. EIP-712 Types and Payload Schema

#### A. Agreement Signing Type
```text
AgreementSign(
  bytes32 agreementId,
  bytes32 agreementHash,
  uint256 rentAmountBdt,
  uint64 startTimestamp,
  uint64 endTimestamp,
  uint256 nonce,
  uint256 deadline
)
```

#### B. Payment Confirmation Type
```text
PaymentConfirm(
  bytes32 paymentId,
  bytes32 agreementId,
  uint256 amountBdt,
  uint8 recordType,
  uint256 nonce,
  uint256 deadline
)
```

### 2.3. Anti-Replay Protections
- **Domain Separation**: Bound to `chainId` and `verifyingContract`, preventing cross-chain replays between local dev, Sepolia, and any other network.
- **On-Chain Nonces**: Contracts maintain `mapping(address => uint256) public nonces`. Every signature consumption increments the nonce.
- **Deadlines**: Signatures include a unix timestamp `deadline` (e.g. 1 hour). Transactions submitted after the deadline revert automatically.

---

## 3. Transaction Lifecycle States

Transactions pass through a deterministic, observable lifecycle managed by the off-chain job queue (`chain_jobs` table in PostgreSQL):

```mermaid
stateDiagram-v2
    [*] --> PREPARED: API creates job & validates signature
    PREPARED --> SUBMITTED: Relayer signs & broadcasts raw tx
    SUBMITTED --> PENDING: In mempool, awaiting inclusion
    PENDING --> CONFIRMED: Mined with >= 2 block confirmations
    PENDING --> STALLED: Gas price spike / timeout (>5 min)
    STALLED --> SUBMITTED: Bump gas (15% tip) & resubmit
    PENDING --> REVERTED: Execution failed on-chain
    REVERTED --> FAILED: Logged in audit table with revert reason
    CONFIRMED --> [*]: DB updated & websocket emitted to UI
    FAILED --> [*]: User notified with actionable remediation
```

1. **`PREPARED`**: Next.js backend generates raw parameters and validates the user's EIP-712 signature.
2. **`SUBMITTED`**: Relayer signs transaction with platform gas key and broadcasts to Sepolia RPC. Transaction hash (`tx_hash`) is recorded.
3. **`PENDING`**: Transaction is active in the mempool.
4. **`CONFIRMED`**: Block inclusion verified with at least 2 confirmations.
5. **`STALLED` / Replacement**: If pending for > 5 minutes, the worker automatically replaces the transaction with identical nonce and a 15% higher `maxPriorityFeePerGas`.
6. **`REVERTED` / `FAILED`**: Revert errors decoded via ABI custom error signatures and saved to `audit_logs`.

---

## 4. Gas Sponsorship Policy

- **Gas Payer**: The platform **Relayer Wallet** pays all gas fees on the Ethereum Sepolia testnet.
- **User Cost**: **Zero BDT / Zero Crypto** cost for tenants and landlords.
- **Quota & Rate Limiting**: To prevent testnet faucet exhaustion, each user account is rate-limited to:
  - Max 3 agreement creations / signatures per day.
  - Max 5 payment recordings per day.
  - Max 2 reviews per completed tenancy.

---

## Open Questions / Needs Verification

- **OQ-WS-01**: Should key generation use browser Web Crypto API (indexedDB encrypted key) or server-side AWS/GCP KMS envelope encryption? *(Recommended: KMS envelope encryption with user PIN for seamless mobile browser support)*.
- **OQ-WS-02**: Verification of Sepolia EIP-1559 base fee spikes and establishing a hard ceiling for max gas price.

---

## Needs Human Review

- Review EIP-712 schema definitions and verify that the gas sponsorship relayer model meets university project evaluation requirements without burdening external evaluators with crypto onboarding.
