// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import { Types } from "../common/Types.sol";

/**
 * @title IAgreementRecord
 * @notice Interface for the Rent_A_Basa immutable tenancy agreement registry.
 * Strictly adheres to:
 *   - Hard Rule 1: Zero money movement (records only).
 *   - Hard Rule 2: Zero personal data on-chain (hashes, addresses, timestamps).
 *   - Hard Rule 6: Immutable locked records.
 */
interface IAgreementRecord {
    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------
    event AgreementCreated(
        bytes32 indexed agreementId,
        bytes32 indexed propertyId,
        address indexed landlord,
        address tenant,
        bytes32 agreementHash
    );

    event AgreementPartySigned(bytes32 indexed agreementId, address indexed party);
    event AgreementFullySigned(bytes32 indexed agreementId, uint64 signedAt);
    event AgreementActivated(bytes32 indexed agreementId, uint64 activatedAt);
    event AgreementEnded(bytes32 indexed agreementId, uint64 endedAt);
    event AgreementTerminated(bytes32 indexed agreementId, uint64 terminatedAt);
    event AgreementDisputed(bytes32 indexed agreementId, address indexed disputingParty, bytes32 disputeReasonHash);
    event DisputeResolved(bytes32 indexed agreementId, uint64 resolvedAt);
    event RelayerUpdated(address indexed previousRelayer, address indexed newRelayer);

    // -------------------------------------------------------------------------
    // State Mutation Functions
    // -------------------------------------------------------------------------

    function createAgreement(
        bytes32 agreementId,
        bytes32 propertyId,
        address landlordWallet,
        address tenantWallet,
        bytes32 agreementHash,
        uint256 rentAmountBdt,
        uint256 depositAmountBdt,
        uint64 startTimestamp,
        uint64 endTimestamp,
        uint16 noticePeriodDays,
        uint8 rentDueDay,
        Types.AgreementTemplate templateType
    ) external returns (bool);

    function signAgreementDirect(bytes32 agreementId) external returns (bool);

    function signAgreement(bytes32 agreementId, bytes calldata signature) external returns (bool);

    function activateAgreement(bytes32 agreementId) external returns (bool);

    function concludeAgreement(bytes32 agreementId) external returns (bool);

    function terminateAgreementMutual(
        bytes32 agreementId,
        bytes calldata landlordSig,
        bytes calldata tenantSig
    ) external returns (bool);

    function raiseDispute(bytes32 agreementId, bytes32 disputeReasonHash) external returns (bool);

    function resolveDispute(
        bytes32 agreementId,
        bytes calldata landlordSig,
        bytes calldata tenantSig
    ) external returns (bool);

    // -------------------------------------------------------------------------
    // View Functions
    // -------------------------------------------------------------------------

    function getAgreement(bytes32 agreementId) external view returns (Types.Agreement memory);

    function isAgreementActive(bytes32 agreementId) external view returns (bool);

    function isAgreementConcluded(bytes32 agreementId) external view returns (bool);

    function getUserAgreements(address user) external view returns (bytes32[] memory);
}
