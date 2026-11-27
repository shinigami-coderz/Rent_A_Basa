// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";
import { ECDSA } from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import { MessageHashUtils } from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import { Types } from "./common/Types.sol";
import { Errors } from "./common/Errors.sol";
import { IAgreementRecord } from "./interfaces/IAgreementRecord.sol";

/**
 * @title AgreementRecord
 * @notice Immutable on-chain tenancy agreement anchor registry for Rent_A_Basa.
 *
 * Enforces:
 *   - Hard Rule 1: No money movement (no payable functions, ether rejected).
 *   - Hard Rule 2: No personal data on-chain (strictly canonical hashes and addresses).
 *   - Hard Rule 6: Immutability once signed and locked.
 *
 * Implements strict state machine: Draft -> Signed -> Active -> Ended / Terminated / Disputed.
 */
contract AgreementRecord is Ownable, IAgreementRecord {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    // -------------------------------------------------------------------------
    // State Storage
    // -------------------------------------------------------------------------

    /// @dev Authorized platform relayer address for gasless meta-transactions
    address public relayer;

    /// @dev Primary registry mapping: agreementId => Agreement struct
    mapping(bytes32 => Types.Agreement) private _agreements;

    /// @dev User indexed agreements: user address => list of agreementIds
    mapping(address => bytes32[]) private _userAgreements;

    // -------------------------------------------------------------------------
    // Modifiers
    // -------------------------------------------------------------------------

    modifier onlyContractParty(bytes32 agreementId) {
        Types.Agreement storage ag = _agreements[agreementId];
        if (msg.sender != ag.landlordWallet && msg.sender != ag.tenantWallet && msg.sender != relayer && msg.sender != owner()) {
            revert Errors.NotAuthorized(msg.sender);
        }
        _;
    }

    modifier onlyRelayerOrOwner() {
        if (msg.sender != relayer && msg.sender != owner()) {
            revert Errors.NotAuthorized(msg.sender);
        }
        _;
    }

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    /**
     * @notice Initializes contract with deployer as owner and initial relayer.
     * @param initialRelayer Authorized platform relayer address
     */
    constructor(address initialRelayer) Ownable(msg.sender) {
        if (initialRelayer == address(0)) {
            revert Errors.ZeroAddress();
        }
        relayer = initialRelayer;
        emit RelayerUpdated(address(0), initialRelayer);
    }

    // -------------------------------------------------------------------------
    // Admin Relayer Configuration
    // -------------------------------------------------------------------------

    /**
     * @notice Updates the platform relayer authorized to submit gasless transactions.
     * @param newRelayer New relayer address
     */
    function setRelayer(address newRelayer) external onlyOwner {
        if (newRelayer == address(0)) {
            revert Errors.ZeroAddress();
        }
        address oldRelayer = relayer;
        relayer = newRelayer;
        emit RelayerUpdated(oldRelayer, newRelayer);
    }

    // -------------------------------------------------------------------------
    // Core Agreement Lifecycle
    // -------------------------------------------------------------------------

    /**
     * @notice Creates a new tenancy agreement anchor on-chain in Draft status.
     * @dev Validates inputs and stores the cryptographic hash of confirmed canonical terms.
     */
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
    ) external override returns (bool) {
        // Access: landlord, tenant, relayer, or owner
        if (msg.sender != landlordWallet && msg.sender != tenantWallet && msg.sender != relayer && msg.sender != owner()) {
            revert Errors.NotAuthorized(msg.sender);
        }

        if (agreementId == bytes32(0) || agreementHash == bytes32(0)) {
            revert Errors.InvalidHash();
        }

        if (_agreements[agreementId].agreementId != bytes32(0)) {
            revert Errors.AgreementAlreadyExists(agreementId);
        }

        if (landlordWallet == address(0) || tenantWallet == address(0)) {
            revert Errors.ZeroAddress();
        }

        if (landlordWallet == tenantWallet) {
            revert Errors.InvalidParties();
        }

        if (startTimestamp >= endTimestamp) {
            revert Errors.InvalidTenancyPeriod(startTimestamp, endTimestamp);
        }

        if (rentDueDay < 1 || rentDueDay > 28) {
            revert Errors.InvalidRentDueDay(rentDueDay);
        }

        Types.Agreement storage ag = _agreements[agreementId];
        ag.agreementId = agreementId;
        ag.propertyId = propertyId;
        ag.landlordWallet = landlordWallet;
        ag.tenantWallet = tenantWallet;
        ag.agreementHash = agreementHash;
        ag.rentAmountBdt = rentAmountBdt;
        ag.depositAmountBdt = depositAmountBdt;
        ag.startTimestamp = startTimestamp;
        ag.endTimestamp = endTimestamp;
        ag.noticePeriodDays = noticePeriodDays;
        ag.rentDueDay = rentDueDay;
        ag.templateType = templateType;
        ag.status = Types.AgreementState.Draft;

        _userAgreements[landlordWallet].push(agreementId);
        _userAgreements[tenantWallet].push(agreementId);

        emit AgreementCreated(agreementId, propertyId, landlordWallet, tenantWallet, agreementHash);
        return true;
    }

    /**
     * @notice Direct signing by msg.sender (landlord or tenant).
     */
    function signAgreementDirect(bytes32 agreementId) external override returns (bool) {
        Types.Agreement storage ag = _agreements[agreementId];
        if (ag.agreementId == bytes32(0)) {
            revert Errors.AgreementNotFound(agreementId);
        }

        if (ag.status != Types.AgreementState.Draft) {
            revert Errors.AgreementNotInDraft(agreementId);
        }

        if (msg.sender == ag.landlordWallet) {
            if (ag.landlordSigned) {
                revert Errors.AlreadySigned(msg.sender);
            }
            ag.landlordSigned = true;
            emit AgreementPartySigned(agreementId, msg.sender);
        } else if (msg.sender == ag.tenantWallet) {
            if (ag.tenantSigned) {
                revert Errors.AlreadySigned(msg.sender);
            }
            ag.tenantSigned = true;
            emit AgreementPartySigned(agreementId, msg.sender);
        } else {
            revert Errors.UnauthorizedSigner(msg.sender);
        }

        _checkAndFinalizeSigning(ag);
        return true;
    }

    /**
     * @notice Signature-based signing over canonical agreementHash (supports gasless relayer).
     * @param agreementId Target agreement ID
     * @param signature Cryptographic signature over agreementHash
     */
    function signAgreement(bytes32 agreementId, bytes calldata signature) external override returns (bool) {
        Types.Agreement storage ag = _agreements[agreementId];
        if (ag.agreementId == bytes32(0)) {
            revert Errors.AgreementNotFound(agreementId);
        }

        if (ag.status != Types.AgreementState.Draft) {
            revert Errors.AgreementNotInDraft(agreementId);
        }

        // Cryptographic verification: verify signature against domain-bound digest or terms hash
        bytes32 boundDigest = keccak256(
            abi.encodePacked(agreementId, ag.agreementHash, "SIGN_AGREEMENT")
        ).toEthSignedMessageHash();
        address recoveredSigner = boundDigest.recover(signature);

        // Allow fallback to direct terms hash
        if (recoveredSigner != ag.landlordWallet && recoveredSigner != ag.tenantWallet) {
            bytes32 ethSignedHash = ag.agreementHash.toEthSignedMessageHash();
            recoveredSigner = ethSignedHash.recover(signature);
        }

        if (recoveredSigner == ag.landlordWallet) {
            if (ag.landlordSigned) {
                revert Errors.AlreadySigned(recoveredSigner);
            }
            ag.landlordSigned = true;
            emit AgreementPartySigned(agreementId, recoveredSigner);
        } else if (recoveredSigner == ag.tenantWallet) {
            if (ag.tenantSigned) {
                revert Errors.AlreadySigned(recoveredSigner);
            }
            ag.tenantSigned = true;
            emit AgreementPartySigned(agreementId, recoveredSigner);
        } else {
            revert Errors.UnauthorizedSigner(recoveredSigner);
        }

        _checkAndFinalizeSigning(ag);
        return true;
    }

    /**
     * @notice Activates an agreement once startTimestamp is reached.
     */
    function activateAgreement(bytes32 agreementId) external override onlyContractParty(agreementId) returns (bool) {
        Types.Agreement storage ag = _agreements[agreementId];
        if (ag.agreementId == bytes32(0)) {
            revert Errors.AgreementNotFound(agreementId);
        }

        if (ag.status != Types.AgreementState.Signed) {
            revert Errors.InvalidState(uint8(ag.status), uint8(Types.AgreementState.Signed));
        }

        if (block.timestamp < ag.startTimestamp) {
            revert Errors.TenancyNotYetCommenced(uint64(block.timestamp), ag.startTimestamp);
        }

        ag.status = Types.AgreementState.Active;
        emit AgreementActivated(agreementId, uint64(block.timestamp));
        return true;
    }

    /**
     * @notice Concludes an agreement once endTimestamp has elapsed.
     */
    function concludeAgreement(bytes32 agreementId) external override onlyContractParty(agreementId) returns (bool) {
        Types.Agreement storage ag = _agreements[agreementId];
        if (ag.agreementId == bytes32(0)) {
            revert Errors.AgreementNotFound(agreementId);
        }

        if (ag.status != Types.AgreementState.Active) {
            revert Errors.InvalidState(uint8(ag.status), uint8(Types.AgreementState.Active));
        }

        if (block.timestamp < ag.endTimestamp) {
            revert Errors.TenancyPeriodNotElapsed(uint64(block.timestamp), ag.endTimestamp);
        }

        ag.status = Types.AgreementState.Ended;
        ag.endedAt = uint64(block.timestamp);
        emit AgreementEnded(agreementId, ag.endedAt);
        return true;
    }

    /**
     * @notice Terminates an active agreement early by mutual cryptographic consent.
     */
    function terminateAgreementMutual(
        bytes32 agreementId,
        bytes calldata landlordSig,
        bytes calldata tenantSig
    ) external override onlyContractParty(agreementId) returns (bool) {
        Types.Agreement storage ag = _agreements[agreementId];
        if (ag.agreementId == bytes32(0)) {
            revert Errors.AgreementNotFound(agreementId);
        }

        if (ag.status != Types.AgreementState.Active) {
            revert Errors.InvalidState(uint8(ag.status), uint8(Types.AgreementState.Active));
        }

        bytes32 terminationDigest = keccak256(abi.encodePacked(agreementId, "TERMINATE_AGREEMENT")).toEthSignedMessageHash();
        address recoveredLandlord = terminationDigest.recover(landlordSig);
        address recoveredTenant = terminationDigest.recover(tenantSig);

        if (recoveredLandlord != ag.landlordWallet || recoveredTenant != ag.tenantWallet) {
            revert Errors.InvalidMutualSignatures();
        }

        ag.status = Types.AgreementState.Terminated;
        ag.endedAt = uint64(block.timestamp);
        emit AgreementTerminated(agreementId, ag.endedAt);
        return true;
    }

    /**
     * @notice Raises a formal dispute on an active agreement.
     */
    function raiseDispute(bytes32 agreementId, bytes32 disputeReasonHash) external override returns (bool) {
        Types.Agreement storage ag = _agreements[agreementId];
        if (ag.agreementId == bytes32(0)) {
            revert Errors.AgreementNotFound(agreementId);
        }

        if (msg.sender != ag.landlordWallet && msg.sender != ag.tenantWallet) {
            revert Errors.NotAuthorized(msg.sender);
        }

        if (ag.status != Types.AgreementState.Active) {
            revert Errors.InvalidState(uint8(ag.status), uint8(Types.AgreementState.Active));
        }

        ag.status = Types.AgreementState.Disputed;
        emit AgreementDisputed(agreementId, msg.sender, disputeReasonHash);
        return true;
    }

    /**
     * @notice Resolves a dispute with mutual agreement signatures.
     */
    function resolveDispute(
        bytes32 agreementId,
        bytes calldata landlordSig,
        bytes calldata tenantSig
    ) external override onlyContractParty(agreementId) returns (bool) {
        Types.Agreement storage ag = _agreements[agreementId];
        if (ag.agreementId == bytes32(0)) {
            revert Errors.AgreementNotFound(agreementId);
        }

        if (ag.status != Types.AgreementState.Disputed) {
            revert Errors.InvalidState(uint8(ag.status), uint8(Types.AgreementState.Disputed));
        }

        bytes32 resolveDigest = keccak256(abi.encodePacked(agreementId, "RESOLVE_DISPUTE")).toEthSignedMessageHash();
        address recoveredLandlord = resolveDigest.recover(landlordSig);
        address recoveredTenant = resolveDigest.recover(tenantSig);

        if (recoveredLandlord != ag.landlordWallet || recoveredTenant != ag.tenantWallet) {
            revert Errors.InvalidMutualSignatures();
        }

        ag.status = Types.AgreementState.Ended;
        ag.endedAt = uint64(block.timestamp);
        emit DisputeResolved(agreementId, ag.endedAt);
        emit AgreementEnded(agreementId, ag.endedAt);
        return true;
    }

    // -------------------------------------------------------------------------
    // View Functions
    // -------------------------------------------------------------------------

    function getAgreement(bytes32 agreementId) external view override returns (Types.Agreement memory) {
        Types.Agreement memory ag = _agreements[agreementId];
        if (ag.agreementId == bytes32(0)) {
            revert Errors.AgreementNotFound(agreementId);
        }
        return ag;
    }

    function isAgreementActive(bytes32 agreementId) external view override returns (bool) {
        return _agreements[agreementId].status == Types.AgreementState.Active;
    }

    function isAgreementConcluded(bytes32 agreementId) external view override returns (bool) {
        Types.AgreementState st = _agreements[agreementId].status;
        return st == Types.AgreementState.Ended || st == Types.AgreementState.Terminated;
    }

    function getUserAgreements(address user) external view override returns (bytes32[] memory) {
        return _userAgreements[user];
    }

    // -------------------------------------------------------------------------
    // Internal Helpers
    // -------------------------------------------------------------------------

    function _checkAndFinalizeSigning(Types.Agreement storage ag) internal {
        if (ag.landlordSigned && ag.tenantSigned) {
            ag.status = Types.AgreementState.Signed;
            ag.signedAt = uint64(block.timestamp);
            emit AgreementFullySigned(ag.agreementId, ag.signedAt);
        }
    }
}
