# 04 — Payment Record Contract Specification

## 1. Contract Overview and Hard Constraint

The `PaymentRecord` contract is an **immutable on-chain ledger of recorded rental and deposit transactions**. 

> [!IMPORTANT]
> **NO MONEY MOVEMENT**: The contract does not hold, receive, transfer, or escrow funds. It possesses zero `payable` functions and zero ERC-20 token interfaces. Every entry is strictly a **record of an off-chain payment** (conducted via cash, bKash, Nagad, or bank wire) that has been acknowledged or confirmed between parties.
> UI and documentation terms are strictly: **"Record payment"** and **"Deposit status recorded"**.

---

## 2. On-Chain Data Model

```text
enum PaymentRecordType {
    Rent,            // 0: Regular monthly rent payment record
    Deposit,         // 1: Initial security deposit record
    DepositRefund,   // 2: Move-out deposit refund record from landlord to tenant
    Utility,         // 3: Gas, electricity, water or service charge record
    DeductionSettled // 4: Deposit deduction agreed and retained by landlord
}

enum PaymentRecordStatus {
    Recorded,  // 0: Submitted by one party, pending confirmation
    Confirmed, // 1: Formally confirmed/acknowledged by the counterparty
    Disputed   // 2: Rejected or flagged as invalid/unreceived by counterparty
}

struct PaymentEntry {
    bytes32 paymentId;          // Idempotency key (UUID hash)
    bytes32 agreementId;        // Reference to parent AgreementRecord
    PaymentRecordType recordType;// Rent, Deposit, DepositRefund, Utility
    uint32 periodMonthYear;     // YYYYMM format (e.g. 202611 for Nov 2026; 0 for deposit)
    uint256 amountBdt;          // Amount recorded in Paisa / BDT
    address payerWallet;        // Party that paid (e.g. tenant for rent)
    address payeeWallet;        // Party that received (e.g. landlord for rent)
    bytes32 receiptSlipHash;    // SHA-256 hash of receipt slip / memo stored in ImageKit
    PaymentRecordStatus status; // Recorded, Confirmed, Disputed
    uint64 recordedAt;          // Timestamp when recorded
    uint64 confirmedAt;         // Timestamp when counterparty confirmed (or 0)
    uint64 disputedAt;          // Timestamp when counterparty disputed (or 0)
}
```

---

## 3. Workflow and Confirmation Flow

```mermaid
sequenceDiagram
    autonumber
    actor Tenant
    actor Landlord
    participant Backend as Next.js API / Relayer
    participant Chain as PaymentRecord Contract

    alt Tenant Records Rent Payment
        Tenant->>Backend: Submit payment details + receipt image
        Backend->>Chain: recordPayment(paymentId, agreementId, RENT, amount, receiptHash)
        Chain-->>Backend: Emit PaymentRecorded(paymentId, agreementId, RENT)
        Backend-->>Landlord: Notification: "Rent payment recorded, please confirm"
        Landlord->>Backend: Acknowledge receipt of funds in bank/bKash
        Backend->>Chain: confirmPayment(paymentId)
        Chain-->>Backend: Emit PaymentConfirmed(paymentId, landlordAddress)
    else Landlord Records Deposit Status Received
        Landlord->>Backend: Record deposit received: ৳ 50,000
        Backend->>Chain: recordPayment(paymentId, agreementId, DEPOSIT, 50000, receiptHash)
        Chain-->>Backend: Emit PaymentRecorded(paymentId, agreementId, DEPOSIT)
        Backend-->>Tenant: Notification: "Landlord recorded deposit receipt, please confirm"
        Tenant->>Backend: Confirm deposit amount matches handed-over cash
        Backend->>Chain: confirmPayment(paymentId)
        Chain-->>Backend: Emit PaymentConfirmed(paymentId, tenantAddress)
    end
```

---

## 4. Idempotency and Duplicate Protection

In rent collections, accidental double-recording or replay attacks are severe risks. The contract enforces strict duplicate prevention:

1. **Unique `paymentId` Registry**: A mapping `mapping(bytes32 => bool) private _registeredPayments` ensures that each `paymentId` (generated as a unique UUID v4 hash) can only be submitted once.
2. **Period Constraint for Rent**: A composite key `keccak256(abi.encodePacked(agreementId, periodMonthYear, PaymentRecordType.Rent))` prevents recording two active rent payments for the exact same tenancy in the same month.
3. **Agreement Verification**: Cross-contract lookup calls `AgreementRecord.getAgreement(agreementId)`:
   - Agreement must exist and have status `Active` (or `Signed` for initial deposit).
   - `payerWallet` and `payeeWallet` must strictly match the tenant and landlord recorded in the agreement.

---

## 5. Specification of Contract Functions

### 5.1. `recordPayment`
- **Inputs**:
  - `bytes32 paymentId`: Unique idempotency key.
  - `bytes32 agreementId`: Active agreement identifier.
  - `uint8 recordType`: `RENT (0)`, `DEPOSIT (1)`, `DEPOSIT_REFUND (2)`, `UTILITY (3)`.
  - `uint32 periodMonthYear`: Target month `YYYYMM` (or `0` for deposit).
  - `uint256 amountBdt`: Recorded amount in BDT / Paisa.
  - `address payer`: Signatory who sent the funds off-chain.
  - `address payee`: Signatory who received the funds off-chain.
  - `bytes32 receiptSlipHash`: SHA-256 of receipt proof.
- **Outputs**: `bool success`
- **Access Control**: Must be caller (`payer` or `payee`) or authorized platform relayer submitting with valid EIP-712 signature.
- **Revert Conditions**:
  - `paymentId` already registered (`PaymentAlreadyRegistered`).
  - Agreement is not active or parties do not match agreement (`InvalidAgreementOrParties`).
  - `amountBdt == 0` (`InvalidAmountZero`).
  - Rent record for `(agreementId, periodMonthYear)` already exists in `Recorded` or `Confirmed` status (`RentAlreadyRecordedForPeriod`).
- **Events Emitted**: `PaymentRecorded(bytes32 indexed paymentId, bytes32 indexed agreementId, uint8 recordType, uint256 amountBdt, address indexed payer, address payee)`

### 5.2. `confirmPayment`
- **Inputs**:
  - `bytes32 paymentId`: Payment entry to confirm.
- **Outputs**: `bool success`
- **Access Control**: Counterparty of the recorder. If tenant recorded rent, only `payee` (landlord) can confirm. If landlord recorded deposit, only `payer` (tenant) can confirm.
- **Revert Conditions**:
  - Payment entry not found (`PaymentNotFound`).
  - Status is not `Recorded` (`PaymentNotPendingConfirmation`).
  - Caller is not the counterparty (`UnauthorizedConfirmParty`).
- **Events Emitted**: `PaymentConfirmed(bytes32 indexed paymentId, address indexed confirmedBy, uint64 confirmedAt)`

### 5.3. `disputePayment`
- **Inputs**:
  - `bytes32 paymentId`: Payment entry to dispute.
  - `bytes32 reasonHash`: SHA-256 hash of off-chain dispute reason.
- **Outputs**: `bool success`
- **Access Control**: Counterparty who did not receive the funds off-chain.
- **Revert Conditions**:
  - Payment entry not found or status is not `Recorded` (`InvalidPaymentForDispute`).
  - Caller is not the counterparty (`UnauthorizedDisputeParty`).
- **Events Emitted**: `PaymentDisputed(bytes32 indexed paymentId, address indexed disputedBy, bytes32 reasonHash, uint64 disputedAt)`

---

## Open Questions / Needs Verification

- **OQ-PR-01**: Can an agreement have multiple partial rent payment records for a single month (e.g. tenant pays half on the 5th and half on the 15th)? If yes, the composite key must allow multiple entries up to the total monthly rent amount.
- **OQ-PR-02**: Automatic confirmation timeout: Should a payment auto-confirm after $N$ days (e.g., 7 days) if the counterparty does not explicitly dispute? *(Recommended: No automatic confirmation on-chain; auto-reminders stay in Next.js backend)*.

---

## Needs Human Review

- Review the duplicate protection rules and confirm whether partial monthly rent payments are permitted in the Rent_A_Basa workflow.
