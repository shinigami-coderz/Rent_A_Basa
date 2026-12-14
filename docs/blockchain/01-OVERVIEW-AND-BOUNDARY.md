# 01 — Overview and System Boundary

## 1. System Boundary and Architectural Scope

Rent_A_Basa operates on a strict **hybrid architecture**: the PostgreSQL database and Next.js backend manage rich application workflows, while the EVM blockchain backend acts as an independent, tamper-evident public witness.

Data written to the blockchain is permanent, globally readable, and immutable. Consequently, privacy, legal liability, and cost necessitate that only the cryptographic commitments and lifecycle states of three core records are persisted on-chain.

```text
+-----------------------------------------------------------------------------------+
|                            OFF-CHAIN (Next.js + Postgres + ImageKit)              |
|                                                                                   |
|  - User Profiles (Names, Phones, NID, Passwords)                                  |
|  - Real Estate Listings (Full Address, Geo-coords, Descriptions, Amenities)       |
|  - Move-in / Move-out Condition Photos and Damage Evidence                       |
|  - Itemized Deposit Deductions & Negotiation Chat                                 |
|  - Community Chat, Notices & Discussion Channels                                  |
|  - Raw Rental PDF Documents & Transaction Receipts                                |
|                                                                                   |
|                   | Canonical JSON Hashing (SHA-256 / Keccak-256)                  |
|                   v                                                               |
+-----------------------------------------------------------------------------------+
|                        ON-CHAIN SMART CONTRACTS (Hardhat / EVM)                   |
|                                                                                   |
|   1. AgreementRecord:                                                             |
|      - bytes32 agreementHash (Canonical Terms Hash)                               |
|      - address landlordWallet, address tenantWallet                               |
|      - uint256 rentAmountBdt, uint8 status, uint64 startTimestamp, endTimestamp   |
|                                                                                   |
|   2. PaymentRecord:                                                               |
|      - bytes32 paymentId, bytes32 agreementId                                     |
|      - uint256 amountBdt, uint8 recordType (Rent/Deposit/Refund)                  |
|      - uint8 status (Recorded/Confirmed/Disputed), uint64 paidAtTimestamp         |
|      - bytes32 receiptHash (SHA-256 of off-chain receipt slip)                    |
|                                                                                   |
|   3. TenancyReview:                                                               |
|      - bytes32 reviewId, bytes32 agreementId                                      |
|      - address reviewer, address targetParty                                      |
|      - uint8 rating (1-5 stars), bytes32 reviewContentHash                        |
|      - uint64 createdAtTimestamp, bool isRevokedByAdmin                           |
+-----------------------------------------------------------------------------------+
```

---

## 2. Field-by-Field Boundary Specification

### 2.1. Agreement Entity

| Field | Stored On-Chain | Stored Off-Chain | On-Chain Type | Purpose / Source of Truth |
|---|---|---|---|---|
| `agreement_id` | Yes | Yes | `bytes32` (UUID hash) | Unique cross-system identifier |
| `landlord_name`, `nid`, `phone` | **NO** | Yes (Encrypted) | *None* | Off-chain only (PII protection) |
| `tenant_name`, `nid`, `phone` | **NO** | Yes (Encrypted) | *None* | Off-chain only (PII protection) |
| `property_full_address` | **NO** | Yes | *None* | Off-chain only (Privacy protection) |
| `property_id` | Yes | Yes | `bytes32` | Pseudonymous identifier linking to listing |
| `landlord_wallet` | Yes | Yes | `address` | Signatory & access control |
| `tenant_wallet` | Yes | Yes | `address` | Signatory & access control |
| `rent_amount_bdt` | Yes | Yes | `uint256` | Monetary baseline (in integer BDT or paisa) |
| `deposit_amount_bdt` | Yes | Yes | `uint256` | Deposit baseline |
| `start_timestamp` | Yes | Yes | `uint64` | Agreement commencement (Unix UTC) |
| `end_timestamp` | Yes | Yes | `uint64` | Agreement termination (Unix UTC) |
| `notice_period_days` | Yes | Yes | `uint16` | Notice requirement |
| `template_id` | Yes | Yes | `uint8` | FixedTerm (1), Sublet (2), Commercial (3) |
| `agreement_hash` | Yes | Yes | `bytes32` | Cryptographic seal of full canonical terms |
| `state` | Yes | Yes | `uint8` | `Draft (0)`, `Signed (1)`, `Active (2)`, `Ended (3)`, `Terminated (4)` |
| `landlord_signature` | Yes | Yes | `bytes` / EIP-712 | Proof of landlord mutual consent |
| `tenant_signature` | Yes | Yes | `bytes` / EIP-712 | Proof of tenant mutual consent |
| `full_contract_text` | **NO** | Yes (Postgres/PDF) | *None* | Stored off-chain; proven via `agreement_hash` |

---

### 2.2. Payment Record Entity

| Field | Stored On-Chain | Stored Off-Chain | On-Chain Type | Purpose / Source of Truth |
|---|---|---|---|---|
| `payment_id` | Yes | Yes | `bytes32` | Idempotency key (UUID/hash) |
| `agreement_id` | Yes | Yes | `bytes32` | Foreign key linking to active agreement |
| `record_type` | Yes | Yes | `uint8` | `RENT (0)`, `DEPOSIT (1)`, `DEPOSIT_REFUND (2)`, `UTILITY (3)` |
| `amount_bdt` | Yes | Yes | `uint256` | Recorded amount in BDT |
| `period_month_year` | Yes | Yes | `uint32` | Formatted `YYYYMM` (e.g. `202611`) |
| `payer_wallet` | Yes | Yes | `address` | Payer's pseudonymous wallet |
| `payee_wallet` | Yes | Yes | `address` | Recipient's pseudonymous wallet |
| `status` | Yes | Yes | `uint8` | `Recorded (0)`, `Confirmed (1)`, `Disputed (2)` |
| `payment_channel` | **NO** | Yes | *None* | `bKash`, `Nagad`, `Bank Transfer`, `Cash` (Off-chain note) |
| `trx_id_or_reference` | **NO** | Yes | *None* | External banking reference (PII risk) |
| `receipt_slip_hash` | Yes | Yes | `bytes32` | SHA-256 hash of receipt image/PDF in ImageKit |
| `recorded_at` | Yes | Yes | `uint64` | Timestamp of recording (Unix UTC) |
| `confirmed_at` | Yes | Yes | `uint64` | Timestamp of counterparty confirmation |

---

### 2.3. Review Entity

| Field | Stored On-Chain | Stored Off-Chain | On-Chain Type | Purpose / Source of Truth |
|---|---|---|---|---|
| `review_id` | Yes | Yes | `bytes32` | Unique review identifier |
| `agreement_id` | Yes | Yes | `bytes32` | Must reference an `Ended` or `Terminated` tenancy |
| `reviewer_wallet` | Yes | Yes | `address` | Must match tenant or landlord of tenancy |
| `target_wallet` | Yes | Yes | `address` | Counterparty receiving the rating |
| `rating` | Yes | Yes | `uint8` | Numerical rating (1 to 5) |
| `review_content_hash` | Yes | Yes | `bytes32` | SHA-256 hash of off-chain review JSON |
| `review_text_content` | **NO** | Yes | *None* | Off-chain text in Postgres (allows moderation/takedown) |
| `created_at` | Yes | Yes | `uint64` | Creation timestamp |
| `is_revoked` | Yes | Yes | `bool` | Flag toggled if court/legal takedown ordered |

---

## 3. Canonicalization and Hashing Algorithm

To ensure mathematical reproducibility between the Next.js TypeScript backend and the EVM smart contracts, document hashing follows strict canonicalization rules.

### 3.1. Hashing Algorithm Standard (Decision D20 Candidate)
- **Hash Function**: `Keccak-256` for on-chain identity commitments (`keccak256(abi.encodePacked(...))`) and `SHA-256` for off-chain file/document verification (`sha256Hex(fileBuffer)`).
- **Agreement Canonicalization (RFC 8785 JSON Canonicalization Scheme - JCS)**:
  1. JSON keys sorted lexicographically by UTF-16 code units.
  2. Whitespace stripped completely (`{"key":"value"}`).
  3. Numbers formatted deterministically (integers without scientific notation or trailing zeroes).
  4. Dates converted strictly to ISO 8601 UTC strings (`YYYY-MM-DDTHH:mm:ssZ`).
  5. UTF-8 encoded before hashing with `keccak256`.

```typescript
// Canonicalization pseudocode for agreement terms
import crypto from "node:crypto";
import canonicalize from "canonical-json";

export function computeAgreementHash(terms: AgreementTermsPayload): string {
  const canonicalJson = canonicalize(terms);
  return "0x" + crypto.createHash("sha256").update(canonicalJson).digest("hex");
}
```

---

## 4. Source of Truth per Field

1. **State Machine Transitions**: The **Blockchain** is the ultimate source of truth for whether an agreement is finalized, whether a payment record is confirmed, or whether a tenancy review is anchored.
2. **Textual Content and Media**: The **PostgreSQL Database** and **S3 Storage** are the authoritative sources for names, text descriptions, photos, and messages.
3. **Reconciliation**: If a discrepancy occurs between PostgreSQL `agreements.status` and on-chain `AgreementRecord.status`, the on-chain status prevails, and an audit warning is generated.

---

## Open Questions / Needs Verification

- **OQ-OB-01**: Should monetary amounts on-chain be stored in whole BDT (`uint256` representing whole Taka) or in Paisa (`1 BDT = 100 Paisa`)? Standardizing on Paisa allows exact utility billing without decimals. *(Cross-references Decision D8)*.
- **OQ-OB-02**: Should the off-chain receipt hash be computed via `SHA-256` (standard Web2 storage hash) or `Keccak-256` (native Solidity gas efficiency)?

---

## Needs Human Review

- Review the complete exclusion of tenant/landlord National ID and phone numbers from on-chain storage to guarantee full compliance with Bangladeshi digital data privacy requirements.
