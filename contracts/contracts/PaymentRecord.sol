// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
import { ECDSA } from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import { MessageHashUtils } from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import { Types } from "./common/Types.sol";
import { Errors } from "./common/Errors.sol";
import { IPaymentRecord } from "./interfaces/IPaymentRecord.sol";
import { IAgreementRecord } from "./interfaces/IAgreementRecord.sol";

/**
 * @title PaymentRecord
 * @notice Immutable on-chain ledger of offline rental and deposit payment receipts for Rent_A_Basa.
 *
 * Enforces:
 *   - Hard Rule 1: Zero money movement. No payable functions, ether transfers strictly rejected.
 *   - Hard Rule 2: Zero personal data on-chain (strictly hashes, timestamps, addresses, and BDT amounts in Paisa).
 *   - Idempotency & duplicate protection for monthly rent periods.
 *   - Dual counterparty confirmation workflow.
 */
contract PaymentRecord is Ownable, IPaymentRecord {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    // -------------------------------------------------------------------------
    // State Storage
    // -------------------------------------------------------------------------

    /// @dev Reference to the AgreementRecord contract for cross-verification
    address public agreementContract;

    /// @dev Authorized platform relayer address for gasless meta-transactions
    address public relayer;

    /// @dev Primary registry mapping: paymentId => PaymentEntry
    mapping(bytes32 => Types.PaymentEntry) private _payments;

    /// @dev Index mapping: agreementId => list of paymentIds
    mapping(bytes32 => bytes32[]) private _agreementPayments;

    /// @dev User indexed payments: user address => list of paymentIds
    mapping(address => bytes32[]) private _userPayments;

    /// @dev Duplicate prevention: agreementId => periodMonthYear => recorded flag
    mapping(bytes32 => mapping(uint32 => bool)) private _rentRecorded;

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    /**
     * @notice Initializes contract with deployer as owner, agreement registry address, and relayer.
     */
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
    // Core Payment Recording
    // -------------------------------------------------------------------------

    /**
     * @notice Records an off-chain payment receipt on-chain in Recorded status.
     * @dev Validates agreement status, party addresses, and period duplicate constraints.
     */
    function recordPayment(Types.RecordPaymentParams calldata params) external override returns (bool) {
        // Access: payer, payee, relayer, or owner
        if (
            msg.sender != params.payerWallet &&
            msg.sender != params.payeeWallet &&
            msg.sender != relayer &&
            msg.sender != owner()
        ) {
            revert Errors.NotAuthorized(msg.sender);
        }

        if (params.paymentId == bytes32(0)) {
            revert Errors.InvalidHash();
        }

        if (_payments[params.paymentId].paymentId != bytes32(0)) {
            revert Errors.PaymentAlreadyExists(params.paymentId);
        }

        if (params.amountBdt == 0) {
            revert Errors.InvalidAmountZero();
        }

        if (params.payerWallet == address(0) || params.payeeWallet == address(0)) {
            revert Errors.ZeroAddress();
        }

        if (params.payerWallet == params.payeeWallet) {
            revert Errors.InvalidParties();
        }

        // Cross-verify against AgreementRecord contract
        Types.Agreement memory ag = IAgreementRecord(agreementContract).getAgreement(params.agreementId);

        // Verify parties match agreement
        bool partiesMatch = (
            (params.payerWallet == ag.tenantWallet && params.payeeWallet == ag.landlordWallet) ||
            (params.payerWallet == ag.landlordWallet && params.payeeWallet == ag.tenantWallet)
        );
        if (!partiesMatch) {
            revert Errors.InvalidAgreementOrParties();
        }

        // Validate state requirements based on record type
        if (params.recordType == Types.PaymentType.Rent) {
            if (ag.status != Types.AgreementState.Active) {
                revert Errors.InvalidAgreementOrParties();
            }
            if (params.periodMonthYear == 0) {
                revert Errors.InvalidHash();
            }
            if (_rentRecorded[params.agreementId][params.periodMonthYear]) {
                revert Errors.RentAlreadyRecordedForPeriod(params.agreementId, params.periodMonthYear);
            }
            _rentRecorded[params.agreementId][params.periodMonthYear] = true;
        } else if (params.recordType == Types.PaymentType.Deposit) {
            // Initial deposit can be recorded once draft or signed or active
            if (
                ag.status != Types.AgreementState.Draft &&
                ag.status != Types.AgreementState.Signed &&
                ag.status != Types.AgreementState.Active
            ) {
                revert Errors.InvalidAgreementOrParties();
            }
        }

        Types.PaymentEntry storage entry = _payments[params.paymentId];
        entry.paymentId = params.paymentId;
        entry.agreementId = params.agreementId;
        entry.recordType = params.recordType;
        entry.periodMonthYear = params.periodMonthYear;
        entry.amountBdt = params.amountBdt;
        entry.payerWallet = params.payerWallet;
        entry.payeeWallet = params.payeeWallet;
        entry.receiptSlipHash = params.receiptSlipHash;
        entry.status = Types.PaymentStatus.Recorded;
        entry.recordedBy = msg.sender;
        entry.recordedAt = uint64(block.timestamp);

        _agreementPayments[params.agreementId].push(params.paymentId);
        _userPayments[params.payerWallet].push(params.paymentId);
        _userPayments[params.payeeWallet].push(params.paymentId);

        emit PaymentRecorded(
            params.paymentId,
            params.agreementId,
            params.recordType,
            params.periodMonthYear,
            params.amountBdt,
            params.payerWallet,
            params.payeeWallet,
            params.receiptSlipHash
        );

        return true;
    }

    /**
     * @notice Direct confirmation of payment receipt by the counterparty.
     */
    function confirmPayment(bytes32 paymentId) external override returns (bool) {
        Types.PaymentEntry storage entry = _payments[paymentId];
        if (entry.paymentId == bytes32(0)) {
            revert Errors.PaymentNotFound(paymentId);
        }

        if (entry.status != Types.PaymentStatus.Recorded) {
            revert Errors.PaymentNotPendingConfirmation(paymentId);
        }

        address counterparty = _getCounterparty(entry);
        if (msg.sender != counterparty && msg.sender != relayer && msg.sender != owner()) {
            revert Errors.UnauthorizedConfirmParty(msg.sender);
        }

        address confirmedBy = (msg.sender == relayer || msg.sender == owner()) ? counterparty : msg.sender;

        entry.status = Types.PaymentStatus.Confirmed;
        entry.confirmedAt = uint64(block.timestamp);

        emit PaymentConfirmed(paymentId, confirmedBy, entry.confirmedAt);
        return true;
    }

    /**
     * @notice Gasless confirmation of payment receipt via counterparty ECDSA signature.
     */
    function confirmPaymentWithSignature(
        bytes32 paymentId,
        bytes calldata signature
    ) external override returns (bool) {
        Types.PaymentEntry storage entry = _payments[paymentId];
        if (entry.paymentId == bytes32(0)) {
            revert Errors.PaymentNotFound(paymentId);
        }

        if (entry.status != Types.PaymentStatus.Recorded) {
            revert Errors.PaymentNotPendingConfirmation(paymentId);
        }

        bytes32 confirmDigest = keccak256(abi.encodePacked(paymentId, "CONFIRM_PAYMENT")).toEthSignedMessageHash();
        address recoveredSigner = confirmDigest.recover(signature);

        address counterparty = _getCounterparty(entry);
        if (recoveredSigner != counterparty) {
            revert Errors.UnauthorizedConfirmParty(recoveredSigner);
        }

        entry.status = Types.PaymentStatus.Confirmed;
        entry.confirmedAt = uint64(block.timestamp);

        emit PaymentConfirmed(paymentId, recoveredSigner, entry.confirmedAt);
        return true;
    }

    /**
     * @notice Direct dispute of a payment record by the counterparty.
     */
    function disputePayment(bytes32 paymentId, bytes32 reasonHash) external override returns (bool) {
        Types.PaymentEntry storage entry = _payments[paymentId];
        if (entry.paymentId == bytes32(0)) {
            revert Errors.PaymentNotFound(paymentId);
        }

        if (entry.status != Types.PaymentStatus.Recorded) {
            revert Errors.PaymentNotPendingConfirmation(paymentId);
        }

        address counterparty = _getCounterparty(entry);
        if (msg.sender != counterparty && msg.sender != relayer && msg.sender != owner()) {
            revert Errors.UnauthorizedDisputeParty(msg.sender);
        }

        address disputedBy = (msg.sender == relayer || msg.sender == owner()) ? counterparty : msg.sender;

        _finalizeDispute(entry, disputedBy, reasonHash);
        return true;
    }

    /**
     * @notice Gasless dispute of a payment record via counterparty ECDSA signature.
     */
    function disputePaymentWithSignature(
        bytes32 paymentId,
        bytes32 reasonHash,
        bytes calldata signature
    ) external override returns (bool) {
        Types.PaymentEntry storage entry = _payments[paymentId];
        if (entry.paymentId == bytes32(0)) {
            revert Errors.PaymentNotFound(paymentId);
        }

        if (entry.status != Types.PaymentStatus.Recorded) {
            revert Errors.PaymentNotPendingConfirmation(paymentId);
        }

        bytes32 disputeDigest = keccak256(abi.encodePacked(paymentId, reasonHash, "DISPUTE_PAYMENT")).toEthSignedMessageHash();
        address recoveredSigner = disputeDigest.recover(signature);

        address counterparty = _getCounterparty(entry);
        if (recoveredSigner != counterparty) {
            revert Errors.UnauthorizedDisputeParty(recoveredSigner);
        }

        _finalizeDispute(entry, recoveredSigner, reasonHash);
        return true;
    }

    // -------------------------------------------------------------------------
    // View Functions
    // -------------------------------------------------------------------------

    function getPayment(bytes32 paymentId) external view override returns (Types.PaymentEntry memory) {
        Types.PaymentEntry memory entry = _payments[paymentId];
        if (entry.paymentId == bytes32(0)) {
            revert Errors.PaymentNotFound(paymentId);
        }
        return entry;
    }

    function getAgreementPayments(bytes32 agreementId) external view override returns (bytes32[] memory) {
        return _agreementPayments[agreementId];
    }

    function getUserPayments(address user) external view override returns (bytes32[] memory) {
        return _userPayments[user];
    }

    function isPaymentConfirmed(bytes32 paymentId) external view override returns (bool) {
        return _payments[paymentId].status == Types.PaymentStatus.Confirmed;
    }

    function isRentRecordedForPeriod(bytes32 agreementId, uint32 periodMonthYear) external view override returns (bool) {
        return _rentRecorded[agreementId][periodMonthYear];
    }

    // -------------------------------------------------------------------------
    // Internal Helpers
    // -------------------------------------------------------------------------

    function _getCounterparty(Types.PaymentEntry storage entry) internal view returns (address) {
        // If recordedBy was payerWallet, counterparty is payeeWallet
        if (entry.recordedBy == entry.payerWallet) {
            return entry.payeeWallet;
        }
        // If recordedBy was payeeWallet, counterparty is payerWallet
        if (entry.recordedBy == entry.payeeWallet) {
            return entry.payerWallet;
        }
        // Default: payeeWallet confirms (e.g. landlord confirms received rent recorded by relayer)
        return entry.payeeWallet;
    }

    function _finalizeDispute(Types.PaymentEntry storage entry, address disputedBy, bytes32 reasonHash) internal {
        entry.status = Types.PaymentStatus.Disputed;
        entry.disputedAt = uint64(block.timestamp);

        // If it was a rent record, unlock the period so corrected entry can be recorded
        if (entry.recordType == Types.PaymentType.Rent) {
            _rentRecorded[entry.agreementId][entry.periodMonthYear] = false;
        }

        emit PaymentDisputed(entry.paymentId, disputedBy, reasonHash, entry.disputedAt);
    }
}
