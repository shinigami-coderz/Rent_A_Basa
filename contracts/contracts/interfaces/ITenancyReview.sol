// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import { Types } from "../common/Types.sol";

/**
 * @title ITenancyReview
 * @notice Interface for the Rent_A_Basa verified tenancy review smart contract.
 * Strictly adheres to:
 *   - Hard Rule 1: Zero money movement.
 *   - Hard Rule 2: Zero personal data on-chain (strictly numeric rating 1..5 and content hash).
 *   - Hard Rule 6: Immutability once submitted, with administrative revocation flags for legal compliance.
 */
interface ITenancyReview {
    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------
    event ReviewSubmitted(
        bytes32 indexed reviewId,
        bytes32 indexed agreementId,
        address indexed reviewer,
        address targetParty,
        uint8 rating,
        bytes32 reviewContentHash
    );

    event ReviewRevoked(
        bytes32 indexed reviewId,
        bytes32 indexed agreementId,
        bytes32 reasonHash,
        uint64 revokedAt
    );

    event AgreementContractUpdated(address indexed previousContract, address indexed newContract);
    event RelayerUpdated(address indexed previousRelayer, address indexed newRelayer);

    // -------------------------------------------------------------------------
    // State Mutation Functions
    // -------------------------------------------------------------------------

    function submitReview(
        bytes32 reviewId,
        bytes32 agreementId,
        uint8 rating,
        bytes32 reviewContentHash
    ) external returns (bool);

    function submitReviewWithSignature(
        bytes32 reviewId,
        bytes32 agreementId,
        uint8 rating,
        bytes32 reviewContentHash,
        bytes calldata signature
    ) external returns (bool);

    function revokeReview(bytes32 reviewId, bytes32 reasonHash) external returns (bool);

    // -------------------------------------------------------------------------
    // View Functions
    // -------------------------------------------------------------------------

    function getReview(bytes32 reviewId) external view returns (Types.ReviewEntry memory);

    function getAgreementReviews(bytes32 agreementId) external view returns (bytes32[] memory);

    function getUserTargetReviews(address targetUser) external view returns (bytes32[] memory);

    function hasReviewed(bytes32 agreementId, address reviewer) external view returns (bool);

    function calculateTrustScore(address targetUser) external view returns (uint256 validCount, uint256 totalRatingPoints);
}
