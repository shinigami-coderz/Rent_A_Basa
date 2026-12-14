# 05 — Review Contract Specification

## 1. Overview and Problem Context

Online tenant-landlord reviews are vulnerable to two critical failure modes:
1. **Fake/Unverified Reviews**: Competitors or malicious actors leaving defamatory reviews without ever having rented the property.
2. **Defamation and Legal Exposure**: Under the Cyber Security Act (2023) and defamation laws of Bangladesh, permanent defamatory claims hosted on an immutable blockchain expose the platform, developers, and users to civil and criminal liability.

The `TenancyReview` smart contract solves both problems through a **cryptographically verifiable tenancy link** combined with a **hybrid content architecture**.

---

## 2. Policy Choices and Owner Decisions

### Decision D22 (Candidate): Content On-Chain — Hash vs. Plaintext
- **Chosen Architecture (Recommended)**: **Off-chain Content with On-chain Hash + Numeric Rating**.
  - On-chain: `rating` (1–5 integer), `agreementId`, `reviewerWallet`, `targetWallet`, `reviewContentHash` (`bytes32`), and `isRevoked` (`bool`).
  - Off-chain (Postgres): The full textual review, photos, category breakdown (cleanliness, communication, timeliness), and responses.
- **Considered and Rejected (Full Plaintext On-chain)**: Storing user comments directly in Solidity `string` storage makes harmful statements impossible to redact, even under legal court orders, and wastes significant testnet gas.

### Decision D23 (Candidate): Who May Review Whom
- **Strict Tenancy Gate**: A user may ONLY submit a review if they were a party to a concluded tenancy:
  - The `agreementId` must exist in `AgreementRecord` with status `Ended` or `Terminated`.
  - The reviewer must be either the `tenantWallet` (reviewing the landlord) or `landlordWallet` (reviewing the tenant).
  - Maximum of **one review per party per completed tenancy**.

### Decision D24 (Candidate): Right-of-Reply and Moderation
- Both parties are granted a 14-day window following move-out settlement to submit their ratings.
- If a party believes a review contains falsehoods, they can submit an official **Right of Reply** off-chain, which is linked directly below the rating.
- In extreme cases involving hate speech or verified extortion, platform administrators can invoke `revokeReview()`, which sets `isRevoked = true` on-chain, rendering the hash void in trust score calculations.

---

## 3. On-Chain Data Model

```text
struct ReviewEntry {
    bytes32 reviewId;           // Unique review hash (UUID)
    bytes32 agreementId;        // Parent completed tenancy
    address reviewerWallet;     // Party authoring the review
    address targetWallet;       // Party being evaluated
    uint8 rating;               // 1 to 5 integer rating
    bytes32 reviewContentHash;  // SHA-256 of canonical off-chain review JSON
    uint64 createdAt;           // Submission timestamp
    bool isRevoked;             // Admin revocation flag for legal compliance
}
```

---

## 4. Anti-Collusion and Tenancy Verification Architecture

```mermaid
sequenceDiagram
    autonumber
    actor Tenant
    actor Landlord
    participant ReviewContract as TenancyReview Contract
    participant AgreementContract as AgreementRecord Contract

    Tenant->>ReviewContract: submitReview(reviewId, agreementId, rating=5, contentHash)
    ReviewContract->>AgreementContract: getAgreement(agreementId)
    AgreementContract-->>ReviewContract: Returns agreement data (status, parties)
    
    Note over ReviewContract: Verification Checks:<br/>1. Agreement.status == Ended || Terminated<br/>2. Tenant is valid signatory<br/>3. Reviewer has not already reviewed this tenancy
    
    ReviewContract-->>Tenant: Review stored on-chain!
    ReviewContract-->>Landlord: Emit ReviewSubmitted(reviewId, targetWallet)
```

---

## 5. Specification of Contract Functions

### 5.1. `submitReview`
- **Inputs**:
  - `bytes32 reviewId`: Idempotency key.
  - `bytes32 agreementId`: Must reference an ended agreement.
  - `uint8 rating`: Integer between 1 and 5.
  - `bytes32 reviewContentHash`: SHA-256 hash of the off-chain review text.
- **Outputs**: `bool success`
- **Access Control**: Must be caller or authorized relayer submitting valid EIP-712 signature from the party.
- **Revert Conditions**:
  - `rating < 1 || rating > 5` (`InvalidRatingOutOfRange`).
  - Agreement status is not `Ended` or `Terminated` (`TenancyNotConcluded`).
  - Caller is neither the tenant nor landlord of `agreementId` (`UnauthorizedReviewer`).
  - Reviewer has already submitted a review for this tenancy (`ReviewAlreadySubmitted`).
  - `reviewContentHash == bytes32(0)` (`InvalidContentHash`).
- **Events Emitted**: `ReviewSubmitted(bytes32 indexed reviewId, bytes32 indexed agreementId, address indexed reviewer, address indexed targetParty, uint8 rating, bytes32 contentHash)`

### 5.2. `revokeReview`
- **Inputs**:
  - `bytes32 reviewId`: Review to revoke.
  - `bytes32 reasonHash`: SHA-256 of administrative/legal takedown justification.
- **Outputs**: `bool success`
- **Access Control**: Contract `Owner` (Multi-sig admin / platform governance).
- **Revert Conditions**:
  - Caller is not authorized admin (`OnlyAdminPermitted`).
  - Review does not exist (`ReviewNotFound`).
  - Review already revoked (`ReviewAlreadyRevoked`).
- **Events Emitted**: `ReviewRevoked(bytes32 indexed reviewId, bytes32 indexed agreementId, bytes32 reasonHash, uint64 revokedAt)`

---

## Open Questions / Needs Verification

- **OQ-RC-01**: Should mutual reviews be kept "blind" (both parties submit without seeing the other's review, and both are revealed simultaneously after 14 days or once both submit)? *(Recommended: Off-chain blind staging via Next.js backend, followed by batch on-chain commitment)*.
- **OQ-RC-02**: Should review rights expire if not claimed within 30 days of move-out? *(Recommended: Yes, enforce `block.timestamp <= agreement.endedAt + 30 days` to prevent retaliatory reviews months later)*.

---

## Needs Human Review

- Review policy decisions D22, D23, and D24 with legal counsel to confirm that storing hashes + numeric ratings on-chain fully shields the platform from defamation and takedown liabilities under Bangladeshi cyber law.
