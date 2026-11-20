# 03 — Agreement Contract Specification

## 1. Contract Overview

The `AgreementRecord` contract is the immutable on-chain registry for rental agreements on Rent_A_Basa. It stores the cryptographic fingerprint of mutually agreed terms, tracks party signatures, enforces tenancy lifecycle state transitions, and serves as the parent record for payments and reviews.

**Key Invariant**: Once signed by both landlord and tenant, terms cannot be updated or overwritten. Any modification requires initiating a new linked agreement or mutually registered amendment version.

---

## 2. On-Chain Data Model

```text
enum AgreementStatus {
    Draft,       // 0: Created on-chain, awaiting one or both signatures
    Signed,      // 1: Signed cryptographically by both landlord and tenant
    Active,      // 2: Commenced (block.timestamp >= startTimestamp)
    Ended,       // 3: Concluded normally at endTimestamp or mutually settled
    Terminated,  // 4: Early mutual termination
    Disputed     // 5: Formally marked under dispute
}

enum AgreementTemplate {
    FixedTermTenancy, // 0: Standard residential flat tenancy (1-2 years)
    SubletRoom,       // 1: Shared apartment / bachelor / single room sublet
    CommercialShop    // 2: Commercial storefront / office lease
}

struct Agreement {
    bytes32 agreementId;          // UUID hash / unique identifier
    bytes32 propertyId;           // Pseudonymous identifier of the listing
    address landlordWallet;       // Public address of the landlord
    address tenantWallet;         // Public address of the tenant
    bytes32 agreementHash;        // SHA-256 / Keccak-256 of canonical agreement JSON
    uint256 rentAmountBdt;        // Monthly rent in Paisa / BDT
    uint256 depositAmountBdt;     // Security deposit amount in Paisa / BDT
    uint64 startTimestamp;        // Lease commencement timestamp (UTC)
    uint64 endTimestamp;          // Lease conclusion timestamp (UTC)
    uint16 noticePeriodDays;      // Notice requirement for termination
    uint8 rentDueDay;             // Day of month rent is due (1-28)
    AgreementTemplate template;   // Template type
    AgreementStatus status;       // Current lifecycle state
    bool landlordSigned;          // True once landlord signature verified
    bool tenantSigned;            // True once tenant signature verified
    uint64 signedAt;              // Timestamp when both signatures were completed
    uint64 endedAt;               // Timestamp when tenancy reached finality
}
```

---

## 3. Agreement Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> Draft: createAgreement()
    Draft --> Draft: signAgreement() [1 of 2 signed]
    Draft --> Signed: signAgreement() [2 of 2 signed]
    Signed --> Active: activateAgreement() [block.timestamp >= startTimestamp]
    Active --> Ended: concludeAgreement() [block.timestamp >= endTimestamp]
    Active --> Terminated: terminateAgreement() [Mutual Consent]
    Active --> Disputed: raiseDispute() [Authorized Party]
    Disputed --> Ended: resolveDispute() [Mutual Agreement]
    Ended --> [*]
    Terminated --> [*]
```

### State Transition Rules
1. **Creation**: An agreement is registered in `Draft` state. It specifies `landlordWallet` and `tenantWallet`.
2. **Signing**: Both parties must submit valid signatures over `agreementHash`. When both have signed, status transitions to `Signed`.
3. **Activation**: Can occur once `block.timestamp >= startTimestamp`. Transitions status to `Active`.
4. **Conclusion**: At or after `endTimestamp`, either party can conclude the agreement, transitioning it to `Ended`.
5. **Early Termination**: Requires cryptographic consent from **both** landlord and tenant.
6. **Dispute**: Either party can flag an `Active` agreement as `Disputed`, freezing certain off-chain actions until resolved.

---

## 4. Template Mapping to On-Chain Commitments

| Template | Template ID | Specific On-Chain Constraints | Full Legal Details (Off-Chain) |
|---|---|---|---|
| **FixedTermTenancy** | `0` | Standard monthly rent due day, notice period (e.g. 30-90 days), fixed duration (max 120 months). | Dhaka flat full inventory, maintenance obligations, family living rules. |
| **SubletRoom** | `1` | Shared utility split rule flag, individual occupant limit integer. | Kitchen access hours, shared bathroom rules, visitor restrictions. |
| **CommercialShop** | `2` | Trade license commitment hash, quarterly rent option, commercial notice period. | Permitted business activities, signage placement, tax/VAT allocation. |

The rich legal text, Bengali clauses, and specific schedules are embedded inside the canonical terms document whose cryptographic digest is stored in `agreementHash`.

---

## 5. Specification of Contract Functions

*(Specification only — No Solidity implementation)*

### 5.1. `createAgreement`
- **Inputs**:
  - `bytes32 agreementId`: Unique agreement UUID hash.
  - `bytes32 propertyId`: Unique listing identifier.
  - `address tenantWallet`: Tenant's address.
  - `bytes32 agreementHash`: Hash of canonical terms.
  - `uint256 rentAmountBdt`: Monthly rent amount.
  - `uint256 depositAmountBdt`: Security deposit amount.
  - `uint64 startTimestamp`: Lease start (Unix timestamp).
  - `uint64 endTimestamp`: Lease end (Unix timestamp).
  - `uint16 noticePeriodDays`: Notice period days (e.g., 60).
  - `uint8 rentDueDay`: Rent due day of month (1 to 28).
  - `uint8 templateType`: Enum (0 = FixedTerm, 1 = Sublet, 2 = Commercial).
- **Outputs**: `bool success`
- **Access Control**: Landlord wallet or authorized platform relayer.
- **Revert Conditions**:
  - `agreementId` already exists (`AgreementAlreadyExists`).
  - `tenantWallet` is zero address or matches caller (`InvalidPartyAddress`).
  - `startTimestamp >= endTimestamp` (`InvalidTenancyPeriod`).
  - `rentDueDay < 1 || rentDueDay > 28` (`InvalidRentDueDay`).
  - `agreementHash == bytes32(0)` (`InvalidAgreementHash`).
- **Events Emitted**: `AgreementCreated(bytes32 indexed agreementId, address indexed landlord, address indexed tenant, bytes32 agreementHash)`

### 5.2. `signAgreement`
- **Inputs**:
  - `bytes32 agreementId`: Agreement identifier.
  - `bytes signature`: Cryptographic signature (ECDSA or EIP-712).
- **Outputs**: `bool success`
- **Access Control**: Must be called by either `landlordWallet` or `tenantWallet` (or submitted with their valid signature).
- **Revert Conditions**:
  - Agreement does not exist or status is not `Draft` (`AgreementNotInDraft`).
  - Signer has already signed (`AlreadySignedByParty`).
  - Signer is neither landlord nor tenant (`UnauthorizedSigner`).
- **Events Emitted**:
  - `AgreementPartySigned(bytes32 indexed agreementId, address indexed party)`
  - `AgreementFullySigned(bytes32 indexed agreementId, uint64 signedAt)` (if both parties have now signed)

### 5.3. `activateAgreement`
- **Inputs**: `bytes32 agreementId`
- **Access Control**: Landlord, Tenant, or Platform Relayer.
- **Revert Conditions**:
  - Status is not `Signed` (`InvalidStatusForActivation`).
  - `block.timestamp < startTimestamp` (`TenancyNotYetCommenced`).
- **Events Emitted**: `AgreementActivated(bytes32 indexed agreementId, uint64 activatedAt)`

### 5.4. `concludeAgreement`
- **Inputs**: `bytes32 agreementId`
- **Access Control**: Landlord, Tenant, or Platform Relayer.
- **Revert Conditions**:
  - Status is not `Active` (`AgreementNotActive`).
  - `block.timestamp < endTimestamp` (`TenancyPeriodNotElapsed`).
- **Events Emitted**: `AgreementEnded(bytes32 indexed agreementId, uint64 endedAt)`

### 5.5. `terminateAgreementMutual`
- **Inputs**:
  - `bytes32 agreementId`
  - `bytes landlordSig`
  - `bytes tenantSig`
- **Access Control**: Either party or Platform Relayer with dual signatures.
- **Revert Conditions**:
  - Status is not `Active` (`AgreementNotActive`).
  - Invalid signature from either party authorizing early termination (`InvalidMutualSignatures`).
- **Events Emitted**: `AgreementTerminated(bytes32 indexed agreementId, uint64 terminatedAt)`

---

## Open Questions / Needs Verification

- **OQ-AC-01**: Should mutual termination require an on-chain penalty fee recorded, or is financial settlement strictly handled off-chain via the Payment Record contract? *(Recommended: keep financial settlement in Payment Record)*.
- **OQ-AC-02**: Should agreements support an `Amendment` state linking to a successor `newAgreementId`, or should the old agreement simply be terminated and a new one created?

---

## Needs Human Review

- Review of the state machine transitions (Draft → Signed → Active → Ended/Terminated/Disputed) to confirm they match real Bangladeshi rental practices and the SDP-4 course specifications.
