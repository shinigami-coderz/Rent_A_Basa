// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/**
 * @title Errors
 * @notice Standardized custom revert errors for Rent_A_Basa smart contracts.
 * Follows contract template review rules: custom errors save gas and provide exact failure reasons.
 */
library Errors {
    /// @dev Thrown when msg.sender lacks permission for this action
    error NotAuthorized(address caller);

    /// @dev Thrown when agreement ID is already registered on-chain
    error AgreementAlreadyExists(bytes32 agreementId);

    /// @dev Thrown when agreement does not exist in registry
    error AgreementNotFound(bytes32 agreementId);

    /// @dev Thrown when landlord and tenant wallets are identical or invalid
    error InvalidParties();

    /// @dev Thrown when startTimestamp is greater than or equal to endTimestamp
    error InvalidTenancyPeriod(uint64 startTimestamp, uint64 endTimestamp);

    /// @dev Thrown when rent due day is outside 1..28
    error InvalidRentDueDay(uint8 rentDueDay);

    /// @dev Thrown when attempting an action that requires Draft status
    error AgreementNotInDraft(bytes32 agreementId);

    /// @dev Thrown when signer address is neither landlord nor tenant
    error UnauthorizedSigner(address signer);

    /// @dev Thrown when mutual termination signatures cannot be verified
    error InvalidMutualSignatures();

    /// @dev Thrown when activation is attempted prior to startTimestamp
    error TenancyNotYetCommenced(uint64 currentTime, uint64 startTimestamp);

    /// @dev Thrown when conclusion is attempted prior to endTimestamp
    error TenancyPeriodNotElapsed(uint64 currentTime, uint64 endTimestamp);

    /// @dev Thrown when state transition is not permitted
    error InvalidState(uint8 currentState, uint8 expectedState);

    /// @dev Thrown when designated party has already signed
    error AlreadySigned(address signer);

    /// @dev Thrown when an agreement is locked and immutable
    error AgreementLocked(bytes32 agreementId);

    /// @dev Thrown when canonical hash provided is empty or invalid
    error InvalidHash();

    /// @dev Thrown when an address parameter is address(0)
    error ZeroAddress();

    /// @dev Thrown when payment receipt identifier is already recorded
    error PaymentAlreadyRecorded(bytes32 paymentHash);

    /// @dev Thrown when payment identifier is already registered
    error PaymentAlreadyExists(bytes32 paymentId);

    /// @dev Thrown when payment record cannot be found
    error PaymentNotFound(bytes32 paymentId);

    /// @dev Thrown when payment amount is zero
    error InvalidAmountZero();

    /// @dev Thrown when rent for the specified agreement and month is already recorded
    error RentAlreadyRecordedForPeriod(bytes32 agreementId, uint32 periodMonthYear);

    /// @dev Thrown when payment is not in Recorded status
    error PaymentNotPendingConfirmation(bytes32 paymentId);

    /// @dev Thrown when caller is not authorized to confirm this payment
    error UnauthorizedConfirmParty(address caller);

    /// @dev Thrown when caller is not authorized to dispute this payment
    error UnauthorizedDisputeParty(address caller);

    /// @dev Thrown when referenced agreement is invalid, inactive, or parties mismatch
    error InvalidAgreementOrParties();

    /// @dev Thrown when a review for a tenancy agreement already exists
    error DuplicateReview(bytes32 agreementId);

    /// @dev Thrown when reviewId is already registered
    error ReviewAlreadyExists(bytes32 reviewId);

    /// @dev Thrown when review cannot be found
    error ReviewNotFound(bytes32 reviewId);

    /// @dev Thrown when review has already been administratively revoked
    error ReviewAlreadyRevoked(bytes32 reviewId);

    /// @dev Thrown when reviewer is not a party to the agreement
    error UnauthorizedReviewer(address reviewer);

    /// @dev Thrown when a review is attempted before agreement is concluded
    error TenancyNotEnded(bytes32 agreementId);

    /// @dev Thrown when rating is outside allowed 1..5 range
    error InvalidRating(uint8 rating);

    /// @dev Thrown when ether transfer is attempted (Hard Rule 1: No money movement)
    error EtherNotAccepted();
}
