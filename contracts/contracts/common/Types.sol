// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/**
 * @title Types
 * @notice Shared enumerations and data types across Rent_A_Basa smart contracts.
 * Strictly complies with Hard Rule 2: Zero PII on-chain (only bytes32 hashes, timestamps, addresses, and enums).
 */
library Types {
    /**
     * @notice Tenancy Agreement lifecycle state machine
     */
    enum AgreementState {
        Draft,      // Initial terms hash committed
        Signed,     // Both parties signed
        Active,     // Move-in confirmed & active
        Ended,      // Tenancy concluded naturally
        Terminated, // Terminated early by mutual agreement
        Disputed    // Formal dispute flagged
    }

    /**
     * @notice Permitted agreement legal template varieties
     */
    enum AgreementTemplate {
        FixedTermTenancy, // 0: Standard residential flat tenancy (1-2 years)
        SubletRoom,       // 1: Shared bachelor / single room sublet
        CommercialShop    // 2: Commercial storefront / shop lease
    }

    /**
     * @notice Complete immutable on-chain record of an agreement.
     * Contains only pseudonymous wallet addresses, canonical hash, amounts, and timestamps (Hard Rule 2).
     */
    struct Agreement {
        bytes32 agreementId;
        bytes32 propertyId;
        address landlordWallet;
        address tenantWallet;
        bytes32 agreementHash;
        uint256 rentAmountBdt;
        uint256 depositAmountBdt;
        uint64 startTimestamp;
        uint64 endTimestamp;
        uint16 noticePeriodDays;
        uint8 rentDueDay;
        AgreementTemplate templateType;
        AgreementState status;
        bool landlordSigned;
        bool tenantSigned;
        uint64 signedAt;
        uint64 endedAt;
    }

    /**
     * @notice Off-chain payment record type categories
     */
    enum PaymentType {
        Rent,            // 0: Monthly rent payment record
        Deposit,         // 1: Advance security deposit record
        DepositRefund,   // 2: Deposit refund after settlement
        Utility,         // 3: Utility bill reimbursement
        DeductionSettled // 4: Deposit deduction agreed and retained by landlord
    }

    /**
     * @notice Lifecycle status of a recorded payment entry
     */
    enum PaymentStatus {
        Recorded,  // 0: Submitted by one party, pending counterparty confirmation
        Confirmed, // 1: Formally acknowledged / confirmed by counterparty
        Disputed   // 2: Flagged as invalid / unreceived by counterparty
    }

    /**
     * @notice Complete on-chain record of an off-chain financial payment receipt.
     * ZERO money movement: strictly records off-chain transactions (Hard Rule 1).
     * ZERO PII: strictly hashes, timestamps, amounts in Paisa, and addresses (Hard Rule 2).
     */
    struct PaymentEntry {
        bytes32 paymentId;
        bytes32 agreementId;
        PaymentType recordType;
        uint32 periodMonthYear;     // YYYYMM format (e.g. 202611; 0 for deposit)
        uint256 amountBdt;          // Amount in Paisa / BDT
        address payerWallet;
        address payeeWallet;
        bytes32 receiptSlipHash;
        PaymentStatus status;
        address recordedBy;
        uint64 recordedAt;
        uint64 confirmedAt;
        uint64 disputedAt;
    }

    /**
     * @notice Parameter struct for recording a payment to prevent stack depth issues
     */
    struct RecordPaymentParams {
        bytes32 paymentId;
        bytes32 agreementId;
        PaymentType recordType;
        uint32 periodMonthYear;
        uint256 amountBdt;
        address payerWallet;
        address payeeWallet;
        bytes32 receiptSlipHash;
    }

    /**
     * @notice Review category
     */
    enum ReviewRole {
        TenantReviewingLandlord,
        LandlordReviewingTenant
    }

    /**
     * @notice Immutable on-chain tenancy review entry.
     * ZERO personal data: strictly hashes, addresses, and numeric rating 1..5 (Hard Rule 2).
     */
    struct ReviewEntry {
        bytes32 reviewId;
        bytes32 agreementId;
        address reviewerWallet;
        address targetWallet;
        uint8 rating;
        bytes32 reviewContentHash;
        uint64 createdAt;
        bool isRevoked;
    }
}
