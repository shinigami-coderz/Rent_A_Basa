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
        Rent,        // Monthly rent payment
        Deposit,     // Advance security deposit
        Refund,      // Deposit refund after settlement
        Utility,     // Utility bill reimbursement
        Maintenance  // Tenant maintenance compensation
    }

    /**
     * @notice Review category
     */
    enum ReviewRole {
        TenantReviewingLandlord,
        LandlordReviewingTenant
    }
}
