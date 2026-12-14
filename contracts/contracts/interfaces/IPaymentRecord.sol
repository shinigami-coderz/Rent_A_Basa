// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import { Types } from "../common/Types.sol";

/**
 * @title IPaymentRecord
 * @notice Interface for the Rent_A_Basa off-chain payment ledger contract.
 * Strictly adheres to:
 *   - Hard Rule 1: Zero money movement (records only, no funds held or transferred).
 *   - Hard Rule 2: Zero personal data on-chain.
 *   - Hard Rule 6: Immutability once confirmed.
 */
interface IPaymentRecord {
    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------
    event PaymentRecorded(
        bytes32 indexed paymentId,
        bytes32 indexed agreementId,
        Types.PaymentType recordType,
        uint32 periodMonthYear,
        uint256 amountBdt,
        address indexed payerWallet,
        address payeeWallet,
        bytes32 receiptSlipHash
    );

    event PaymentConfirmed(bytes32 indexed paymentId, address indexed confirmedBy, uint64 confirmedAt);
    event PaymentDisputed(bytes32 indexed paymentId, address indexed disputedBy, bytes32 reasonHash, uint64 disputedAt);
    event AgreementContractUpdated(address indexed previousContract, address indexed newContract);
    event RelayerUpdated(address indexed previousRelayer, address indexed newRelayer);

    // -------------------------------------------------------------------------
    // State Mutation Functions
    // -------------------------------------------------------------------------

    function recordPayment(Types.RecordPaymentParams calldata params) external returns (bool);

    function confirmPayment(bytes32 paymentId) external returns (bool);

    function confirmPaymentWithSignature(bytes32 paymentId, bytes calldata signature) external returns (bool);

    function disputePayment(bytes32 paymentId, bytes32 reasonHash) external returns (bool);

    function disputePaymentWithSignature(
        bytes32 paymentId,
        bytes32 reasonHash,
        bytes calldata signature
    ) external returns (bool);

    // -------------------------------------------------------------------------
    // View Functions
    // -------------------------------------------------------------------------

    function getPayment(bytes32 paymentId) external view returns (Types.PaymentEntry memory);

    function getAgreementPayments(bytes32 agreementId) external view returns (bytes32[] memory);

    function getUserPayments(address user) external view returns (bytes32[] memory);

    function isPaymentConfirmed(bytes32 paymentId) external view returns (bool);

    function isRentRecordedForPeriod(bytes32 agreementId, uint32 periodMonthYear) external view returns (bool);
}
