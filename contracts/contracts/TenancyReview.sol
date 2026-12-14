// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
import { ECDSA } from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import { MessageHashUtils } from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import { Types } from "./common/Types.sol";
import { Errors } from "./common/Errors.sol";
import { ITenancyReview } from "./interfaces/ITenancyReview.sol";
import { IAgreementRecord } from "./interfaces/IAgreementRecord.sol";

/**
 * @title TenancyReview
 * @notice Immutable on-chain tenancy review anchor contract for Rent_A_Basa.
 *
 * Enforces:
 *   - Hard Rule 1: Zero money movement. No payable functions, ether transfers strictly rejected.
 *   - Hard Rule 2: Zero PII on-chain (strictly ratings 1..5 and content hashes).
 *   - Anti-collusion: only verified signatories of a concluded tenancy may submit a review.
 *   - Single review per party per concluded agreement.
 *   - Legal compliance: platform governance can revoke reviews containing verified defamation/extortion.
 */
contract TenancyReview is Ownable, ITenancyReview {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    // -------------------------------------------------------------------------
    // State Storage
    // -------------------------------------------------------------------------

    /// @dev Reference to the AgreementRecord contract for cross-verification
    address public agreementContract;

    /// @dev Authorized platform relayer address for gasless meta-transactions
    address public relayer;

    /// @dev Primary registry mapping: reviewId => ReviewEntry
    mapping(bytes32 => Types.ReviewEntry) private _reviews;

    /// @dev Agreement index: agreementId => list of reviewIds
    mapping(bytes32 => bytes32[]) private _agreementReviews;

    /// @dev Target user index: targetUser address => list of reviewIds evaluating them
    mapping(address => bytes32[]) private _userTargetReviews;

    /// @dev Duplicate prevention: agreementId => reviewer address => hasReviewed flag
    mapping(bytes32 => mapping(address => bool)) private _hasReviewed;

    /// @dev O(1) trust score cache: targetUser => active valid review count
    mapping(address => uint256) private _userValidCount;

    /// @dev O(1) trust score cache: targetUser => active total rating points
    mapping(address => uint256) private _userTotalPoints;

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    constructor(address initialAgreementContract, address initialRelayer) Ownable(msg.sender) {
        if (initialAgreementContract == address(0) || initialRelayer == address(0)) {
            revert Errors.ZeroAddress();
        }
        agreementContract = initialAgreementContract;
        relayer = initialRelayer;
        emit AgreementContractUpdated(address(0), initialAgreementContract);
        emit RelayerUpdated(address(0), initialRelayer);
    }

    // -------------------------------------------------------------------------
    // Admin Configuration
    // -------------------------------------------------------------------------

    function setAgreementContract(address newAgreementContract) external onlyOwner {
        if (newAgreementContract == address(0)) {
            revert Errors.ZeroAddress();
        }
        address oldContract = agreementContract;
        agreementContract = newAgreementContract;
        emit AgreementContractUpdated(oldContract, newAgreementContract);
    }

    function setRelayer(address newRelayer) external onlyOwner {
        if (newRelayer == address(0)) {
            revert Errors.ZeroAddress();
        }
        address oldRelayer = relayer;
        relayer = newRelayer;
        emit RelayerUpdated(oldRelayer, newRelayer);
    }

    // -------------------------------------------------------------------------
    // Core Review Submission
    // -------------------------------------------------------------------------

    /**
     * @notice Direct review submission by a concluded agreement's landlord or tenant.
     */
    function submitReview(
        bytes32 reviewId,
        bytes32 agreementId,
        uint8 rating,
        bytes32 reviewContentHash
    ) external override returns (bool) {
        return _processReview(reviewId, agreementId, rating, reviewContentHash, msg.sender);
    }

    /**
     * @notice Gasless review submission via reviewer's ECDSA signature through platform relayer.
     */
    function submitReviewWithSignature(
        bytes32 reviewId,
        bytes32 agreementId,
        uint8 rating,
        bytes32 reviewContentHash,
        bytes calldata signature
    ) external override returns (bool) {
        bytes32 digest = keccak256(
            abi.encodePacked(block.chainid, address(this), reviewId, agreementId, rating, reviewContentHash, "SUBMIT_REVIEW")
        ).toEthSignedMessageHash();

        address recoveredReviewer = digest.recover(signature);
        return _processReview(reviewId, agreementId, rating, reviewContentHash, recoveredReviewer);
    }

    /**
     * @notice Administrative revocation of a review violating legal, hate speech, or extortion rules.
     * Sets `isRevoked = true` so the review is excluded from trust score calculations.
     */
    function revokeReview(bytes32 reviewId, bytes32 reasonHash) external override onlyOwner returns (bool) {
        Types.ReviewEntry storage entry = _reviews[reviewId];
        if (entry.reviewId == bytes32(0)) {
            revert Errors.ReviewNotFound(reviewId);
        }

        if (entry.isRevoked) {
            revert Errors.ReviewAlreadyRevoked(reviewId);
        }

        entry.isRevoked = true;
        if (_userValidCount[entry.targetWallet] > 0) {
            _userValidCount[entry.targetWallet] -= 1;
        }
        if (_userTotalPoints[entry.targetWallet] >= entry.rating) {
            _userTotalPoints[entry.targetWallet] -= entry.rating;
        }

        emit ReviewRevoked(reviewId, entry.agreementId, reasonHash, uint64(block.timestamp));
        return true;
    }

    // -------------------------------------------------------------------------
    // View Functions
    // -------------------------------------------------------------------------

    function getReview(bytes32 reviewId) external view override returns (Types.ReviewEntry memory) {
        Types.ReviewEntry memory entry = _reviews[reviewId];
        if (entry.reviewId == bytes32(0)) {
            revert Errors.ReviewNotFound(reviewId);
        }
        return entry;
    }

    function getAgreementReviews(bytes32 agreementId) external view override returns (bytes32[] memory) {
        return _agreementReviews[agreementId];
    }

    function getUserTargetReviews(address targetUser) external view override returns (bytes32[] memory) {
        return _userTargetReviews[targetUser];
    }

    function hasReviewed(bytes32 agreementId, address reviewer) external view override returns (bool) {
        return _hasReviewed[agreementId][reviewer];
    }

    /**
     * @notice Returns aggregate trust score points and active review count for a target user in O(1) time.
     * Excludes revoked reviews from the total without unbounded array iterations.
     */
    function calculateTrustScore(
        address targetUser
    ) external view override returns (uint256 validCount, uint256 totalRatingPoints) {
        return (_userValidCount[targetUser], _userTotalPoints[targetUser]);
    }

    // -------------------------------------------------------------------------
    // Internal Helper
    // -------------------------------------------------------------------------

    function _processReview(
        bytes32 reviewId,
        bytes32 agreementId,
        uint8 rating,
        bytes32 reviewContentHash,
        address reviewer
    ) internal returns (bool) {
        if (reviewId == bytes32(0) || reviewContentHash == bytes32(0)) {
            revert Errors.InvalidHash();
        }

        if (_reviews[reviewId].reviewId != bytes32(0)) {
            revert Errors.ReviewAlreadyExists(reviewId);
        }

        if (rating < 1 || rating > 5) {
            revert Errors.InvalidRating(rating);
        }

        // Cross-verify with AgreementRecord
        Types.Agreement memory ag = IAgreementRecord(agreementContract).getAgreement(agreementId);

        // Agreement must be concluded (Ended or Terminated)
        if (ag.status != Types.AgreementState.Ended && ag.status != Types.AgreementState.Terminated) {
            revert Errors.TenancyNotEnded(agreementId);
        }

        // Reviewer must be party to agreement, and determine target
        address targetParty;
        if (reviewer == ag.tenantWallet) {
            targetParty = ag.landlordWallet;
        } else if (reviewer == ag.landlordWallet) {
            targetParty = ag.tenantWallet;
        } else {
            revert Errors.UnauthorizedReviewer(reviewer);
        }

        // Duplicate review prevention for this tenancy
        if (_hasReviewed[agreementId][reviewer]) {
            revert Errors.DuplicateReview(agreementId);
        }

        _hasReviewed[agreementId][reviewer] = true;

        Types.ReviewEntry storage entry = _reviews[reviewId];
        entry.reviewId = reviewId;
        entry.agreementId = agreementId;
        entry.reviewerWallet = reviewer;
        entry.targetWallet = targetParty;
        entry.rating = rating;
        entry.reviewContentHash = reviewContentHash;
        entry.createdAt = uint64(block.timestamp);
        entry.isRevoked = false;

        _agreementReviews[agreementId].push(reviewId);
        _userTargetReviews[targetParty].push(reviewId);

        _userValidCount[targetParty] += 1;
        _userTotalPoints[targetParty] += rating;

        emit ReviewSubmitted(reviewId, agreementId, reviewer, targetParty, rating, reviewContentHash);
        return true;
    }
}
