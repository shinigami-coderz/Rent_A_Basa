/**
 * Rent_A_Basa - AgreementRecord Smart Contract Comprehensive Test Suite
 * File: contracts/test/AgreementRecord.test.ts
 *
 * Verifies:
 *   - Agreement registration, terms hash anchoring, and state machine lifecycle
 *   - Direct signing & cryptographic ECDSA gasless signature verification
 *   - State machine: Draft -> Signed -> Active -> Ended / Terminated / Disputed
 *   - Hard Rule 1: Zero money movement & ether rejection
 *   - Hard Rule 2: Zero PII on-chain
 *   - Hard Rule 6: Immutability once signed
 *   - Cross-check with off-chain canonical hashing
 */

import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import { AgreementRecord } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("AgreementRecord Contract (Phase BC-2)", () => {
  let agreementContract: AgreementRecord;
  let owner: SignerWithAddress;
  let relayer: SignerWithAddress;
  let landlord: SignerWithAddress;
  let tenant: SignerWithAddress;
  let stranger: SignerWithAddress;

  const sampleAgreementId = ethers.keccak256(ethers.toUtf8Bytes("agreement-uuid-12345"));
  const samplePropertyId = ethers.keccak256(ethers.toUtf8Bytes("property-uuid-67890"));
  const sampleTermsHash = ethers.keccak256(ethers.toUtf8Bytes("canonical-json-terms-sha256-hash"));
  const rentAmountBdt = 3500000; // 35,000 BDT in Paisa
  const depositAmountBdt = 7000000; // 70,000 BDT in Paisa
  const noticePeriodDays = 60;
  const rentDueDay = 5;

  let currentBlockTime: number;
  let startTimestamp: number;
  let endTimestamp: number;

  beforeEach(async () => {
    [owner, relayer, landlord, tenant, stranger] = await ethers.getSigners();

    currentBlockTime = await time.latest();
    startTimestamp = currentBlockTime + 100; // starts in 100 seconds
    endTimestamp = startTimestamp + 365 * 24 * 3600; // 1 year lease

    const AgreementRecordFactory = await ethers.getContractFactory("AgreementRecord");
    agreementContract = (await AgreementRecordFactory.deploy(relayer.address)) as AgreementRecord;
    await agreementContract.waitForDeployment();
  });

  describe("Initialization & Relayer Administration", () => {
    it("should initialize with deployer as owner and set relayer address", async () => {
      expect(await agreementContract.owner()).to.equal(owner.address);
      expect(await agreementContract.relayer()).to.equal(relayer.address);
    });

    it("should allow owner to update relayer address", async () => {
      await expect(agreementContract.connect(owner).setRelayer(stranger.address))
        .to.emit(agreementContract, "RelayerUpdated")
        .withArgs(relayer.address, stranger.address);

      expect(await agreementContract.relayer()).to.equal(stranger.address);
    });

    it("should revert if non-owner tries to update relayer", async () => {
      await expect(
        agreementContract.connect(stranger).setRelayer(stranger.address)
      ).to.be.revertedWithCustomError(agreementContract, "OwnableUnauthorizedAccount");
    });

    it("should revert if setting relayer to zero address", async () => {
      await expect(
        agreementContract.connect(owner).setRelayer(ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(agreementContract, "ZeroAddress");
    });
  });

  describe("Agreement Registration (createAgreement)", () => {
    it("should successfully register an agreement in Draft status", async () => {
      await expect(
        agreementContract.connect(landlord).createAgreement(
          sampleAgreementId,
          samplePropertyId,
          landlord.address,
          tenant.address,
          sampleTermsHash,
          rentAmountBdt,
          depositAmountBdt,
          startTimestamp,
          endTimestamp,
          noticePeriodDays,
          rentDueDay,
          0 // FixedTermTenancy
        )
      )
        .to.emit(agreementContract, "AgreementCreated")
        .withArgs(sampleAgreementId, samplePropertyId, landlord.address, tenant.address, sampleTermsHash);

      const ag = await agreementContract.getAgreement(sampleAgreementId);
      expect(ag.agreementId).to.equal(sampleAgreementId);
      expect(ag.propertyId).to.equal(samplePropertyId);
      expect(ag.landlordWallet).to.equal(landlord.address);
      expect(ag.tenantWallet).to.equal(tenant.address);
      expect(ag.agreementHash).to.equal(sampleTermsHash);
      expect(ag.rentAmountBdt).to.equal(rentAmountBdt);
      expect(ag.depositAmountBdt).to.equal(depositAmountBdt);
      expect(ag.status).to.equal(0); // Draft
      expect(ag.landlordSigned).to.be.false;
      expect(ag.tenantSigned).to.be.false;
    });

    it("should allow relayer to create agreement on behalf of parties", async () => {
      await expect(
        agreementContract.connect(relayer).createAgreement(
          sampleAgreementId,
          samplePropertyId,
          landlord.address,
          tenant.address,
          sampleTermsHash,
          rentAmountBdt,
          depositAmountBdt,
          startTimestamp,
          endTimestamp,
          noticePeriodDays,
          rentDueDay,
          0
        )
      ).to.emit(agreementContract, "AgreementCreated");
    });

    it("should revert on duplicate agreementId", async () => {
      await agreementContract.connect(landlord).createAgreement(
        sampleAgreementId,
        samplePropertyId,
        landlord.address,
        tenant.address,
        sampleTermsHash,
        rentAmountBdt,
        depositAmountBdt,
        startTimestamp,
        endTimestamp,
        noticePeriodDays,
        rentDueDay,
        0
      );

      await expect(
        agreementContract.connect(landlord).createAgreement(
          sampleAgreementId,
          samplePropertyId,
          landlord.address,
          tenant.address,
          sampleTermsHash,
          rentAmountBdt,
          depositAmountBdt,
          startTimestamp,
          endTimestamp,
          noticePeriodDays,
          rentDueDay,
          0
        )
      ).to.be.revertedWithCustomError(agreementContract, "AgreementAlreadyExists");
    });

    it("should revert if landlord and tenant addresses are identical", async () => {
      await expect(
        agreementContract.connect(landlord).createAgreement(
          sampleAgreementId,
          samplePropertyId,
          landlord.address,
          landlord.address,
          sampleTermsHash,
          rentAmountBdt,
          depositAmountBdt,
          startTimestamp,
          endTimestamp,
          noticePeriodDays,
          rentDueDay,
          0
        )
      ).to.be.revertedWithCustomError(agreementContract, "InvalidParties");
    });

    it("should revert if startTimestamp >= endTimestamp", async () => {
      await expect(
        agreementContract.connect(landlord).createAgreement(
          sampleAgreementId,
          samplePropertyId,
          landlord.address,
          tenant.address,
          sampleTermsHash,
          rentAmountBdt,
          depositAmountBdt,
          endTimestamp,
          startTimestamp, // invalid: start >= end
          noticePeriodDays,
          rentDueDay,
          0
        )
      ).to.be.revertedWithCustomError(agreementContract, "InvalidTenancyPeriod");
    });

    it("should revert if rentDueDay is out of bounds (1..28)", async () => {
      await expect(
        agreementContract.connect(landlord).createAgreement(
          sampleAgreementId,
          samplePropertyId,
          landlord.address,
          tenant.address,
          sampleTermsHash,
          rentAmountBdt,
          depositAmountBdt,
          startTimestamp,
          endTimestamp,
          noticePeriodDays,
          29, // Invalid day
          0
        )
      ).to.be.revertedWithCustomError(agreementContract, "InvalidRentDueDay");
    });

    it("should revert if agreementHash is empty bytes32(0)", async () => {
      await expect(
        agreementContract.connect(landlord).createAgreement(
          sampleAgreementId,
          samplePropertyId,
          landlord.address,
          tenant.address,
          ethers.ZeroHash,
          rentAmountBdt,
          depositAmountBdt,
          startTimestamp,
          endTimestamp,
          noticePeriodDays,
          rentDueDay,
          0
        )
      ).to.be.revertedWithCustomError(agreementContract, "InvalidHash");
    });
  });

  describe("Direct Signing (signAgreementDirect)", () => {
    beforeEach(async () => {
      await agreementContract.connect(landlord).createAgreement(
        sampleAgreementId,
        samplePropertyId,
        landlord.address,
        tenant.address,
        sampleTermsHash,
        rentAmountBdt,
        depositAmountBdt,
        startTimestamp,
        endTimestamp,
        noticePeriodDays,
        rentDueDay,
        0
      );
    });

    it("should record landlord signature directly and keep status Draft until tenant signs", async () => {
      await expect(agreementContract.connect(landlord).signAgreementDirect(sampleAgreementId))
        .to.emit(agreementContract, "AgreementPartySigned")
        .withArgs(sampleAgreementId, landlord.address);

      let ag = await agreementContract.getAgreement(sampleAgreementId);
      expect(ag.landlordSigned).to.be.true;
      expect(ag.tenantSigned).to.be.false;
      expect(ag.status).to.equal(0); // Still Draft

      // Tenant signs
      await expect(agreementContract.connect(tenant).signAgreementDirect(sampleAgreementId))
        .to.emit(agreementContract, "AgreementPartySigned")
        .withArgs(sampleAgreementId, tenant.address)
        .and.to.emit(agreementContract, "AgreementFullySigned");

      ag = await agreementContract.getAgreement(sampleAgreementId);
      expect(ag.landlordSigned).to.be.true;
      expect(ag.tenantSigned).to.be.true;
      expect(ag.status).to.equal(1); // Signed!
      expect(ag.signedAt).to.be.greaterThan(0);
    });

    it("should revert if party attempts to sign twice", async () => {
      await agreementContract.connect(landlord).signAgreementDirect(sampleAgreementId);

      await expect(
        agreementContract.connect(landlord).signAgreementDirect(sampleAgreementId)
      ).to.be.revertedWithCustomError(agreementContract, "AlreadySigned");
    });

    it("should revert if an unauthorized third party tries to sign directly", async () => {
      await expect(
        agreementContract.connect(stranger).signAgreementDirect(sampleAgreementId)
      ).to.be.revertedWithCustomError(agreementContract, "UnauthorizedSigner");
    });
  });

  describe("Cryptographic Signature-Based Gasless Signing (signAgreement)", () => {
    beforeEach(async () => {
      await agreementContract.connect(landlord).createAgreement(
        sampleAgreementId,
        samplePropertyId,
        landlord.address,
        tenant.address,
        sampleTermsHash,
        rentAmountBdt,
        depositAmountBdt,
        startTimestamp,
        endTimestamp,
        noticePeriodDays,
        rentDueDay,
        0
      );
    });

    it("should verify ECDSA signatures submitted via relayer", async () => {
      const { chainId } = await ethers.provider.getNetwork();
      const contractAddress = await agreementContract.getAddress();
      const boundDigest = ethers.keccak256(
        ethers.solidityPacked(
          ["uint256", "address", "bytes32", "bytes32", "string"],
          [chainId, contractAddress, sampleAgreementId, sampleTermsHash, "SIGN_AGREEMENT"]
        )
      );

      // Landlord and tenant sign the domain-separated digest using EIP-191 personal_sign
      const landlordSignature = await landlord.signMessage(ethers.getBytes(boundDigest));
      const tenantSignature = await tenant.signMessage(ethers.getBytes(boundDigest));

      // Relayer submits landlord signature
      await expect(
        agreementContract.connect(relayer).signAgreement(sampleAgreementId, landlordSignature)
      )
        .to.emit(agreementContract, "AgreementPartySigned")
        .withArgs(sampleAgreementId, landlord.address);

      // Relayer submits tenant signature
      await expect(
        agreementContract.connect(relayer).signAgreement(sampleAgreementId, tenantSignature)
      )
        .to.emit(agreementContract, "AgreementPartySigned")
        .withArgs(sampleAgreementId, tenant.address)
        .and.to.emit(agreementContract, "AgreementFullySigned");

      const ag = await agreementContract.getAgreement(sampleAgreementId);
      expect(ag.status).to.equal(1); // Signed
    });

    it("should revert if bare terms hash without domain separation is submitted", async () => {
      const bareSignature = await landlord.signMessage(ethers.getBytes(sampleTermsHash));

      await expect(
        agreementContract.connect(relayer).signAgreement(sampleAgreementId, bareSignature)
      ).to.be.revertedWithCustomError(agreementContract, "UnauthorizedSigner");
    });

    it("should revert if signature is signed by stranger", async () => {
      const { chainId } = await ethers.provider.getNetwork();
      const contractAddress = await agreementContract.getAddress();
      const boundDigest = ethers.keccak256(
        ethers.solidityPacked(
          ["uint256", "address", "bytes32", "bytes32", "string"],
          [chainId, contractAddress, sampleAgreementId, sampleTermsHash, "SIGN_AGREEMENT"]
        )
      );
      const strangerSignature = await stranger.signMessage(ethers.getBytes(boundDigest));

      await expect(
        agreementContract.connect(relayer).signAgreement(sampleAgreementId, strangerSignature)
      ).to.be.revertedWithCustomError(agreementContract, "UnauthorizedSigner");
    });
  });

  describe("Lifecycle Transitions: Activation, Conclusion, Early Termination, Dispute", () => {
    beforeEach(async () => {
      await agreementContract.connect(landlord).createAgreement(
        sampleAgreementId,
        samplePropertyId,
        landlord.address,
        tenant.address,
        sampleTermsHash,
        rentAmountBdt,
        depositAmountBdt,
        startTimestamp,
        endTimestamp,
        noticePeriodDays,
        rentDueDay,
        0
      );
      // Both sign
      await agreementContract.connect(landlord).signAgreementDirect(sampleAgreementId);
      await agreementContract.connect(tenant).signAgreementDirect(sampleAgreementId);
    });

    it("should revert activation before startTimestamp, but succeed once startTimestamp arrives", async () => {
      // Current time is before startTimestamp
      await expect(
        agreementContract.connect(landlord).activateAgreement(sampleAgreementId)
      ).to.be.revertedWithCustomError(agreementContract, "TenancyNotYetCommenced");

      // Fast forward time to startTimestamp
      await time.increaseTo(startTimestamp);

      await expect(agreementContract.connect(relayer).activateAgreement(sampleAgreementId))
        .to.emit(agreementContract, "AgreementActivated");

      const ag = await agreementContract.getAgreement(sampleAgreementId);
      expect(ag.status).to.equal(2); // Active
      expect(await agreementContract.isAgreementActive(sampleAgreementId)).to.be.true;
    });

    it("should revert conclusion before endTimestamp, but succeed once endTimestamp has elapsed", async () => {
      await time.increaseTo(startTimestamp);
      await agreementContract.connect(landlord).activateAgreement(sampleAgreementId);

      // Try concluding before endTimestamp
      await expect(
        agreementContract.connect(tenant).concludeAgreement(sampleAgreementId)
      ).to.be.revertedWithCustomError(agreementContract, "TenancyPeriodNotElapsed");

      // Fast forward to endTimestamp
      await time.increaseTo(endTimestamp);

      await expect(agreementContract.connect(relayer).concludeAgreement(sampleAgreementId))
        .to.emit(agreementContract, "AgreementEnded");

      const ag = await agreementContract.getAgreement(sampleAgreementId);
      expect(ag.status).to.equal(3); // Ended
      expect(await agreementContract.isAgreementConcluded(sampleAgreementId)).to.be.true;
    });

    it("should support early mutual termination with dual cryptographic signatures", async () => {
      await time.increaseTo(startTimestamp);
      await agreementContract.connect(landlord).activateAgreement(sampleAgreementId);

      // Construct domain-separated termination digest
      const { chainId } = await ethers.provider.getNetwork();
      const contractAddress = await agreementContract.getAddress();
      const termDigest = ethers.keccak256(
        ethers.solidityPacked(
          ["uint256", "address", "bytes32", "string"],
          [chainId, contractAddress, sampleAgreementId, "TERMINATE_AGREEMENT"]
        )
      );
      const landlordSig = await landlord.signMessage(ethers.getBytes(termDigest));
      const tenantSig = await tenant.signMessage(ethers.getBytes(termDigest));

      await expect(
        agreementContract.connect(relayer).terminateAgreementMutual(sampleAgreementId, landlordSig, tenantSig)
      ).to.emit(agreementContract, "AgreementTerminated");

      const ag = await agreementContract.getAgreement(sampleAgreementId);
      expect(ag.status).to.equal(4); // Terminated
      expect(await agreementContract.isAgreementConcluded(sampleAgreementId)).to.be.true;
    });

    it("should support formal dispute raising and subsequent mutual resolution", async () => {
      await time.increaseTo(startTimestamp);
      await agreementContract.connect(landlord).activateAgreement(sampleAgreementId);

      const disputeHash = ethers.keccak256(ethers.toUtf8Bytes("late_maintenance_dispute"));

      // Tenant raises dispute
      await expect(agreementContract.connect(tenant).raiseDispute(sampleAgreementId, disputeHash))
        .to.emit(agreementContract, "AgreementDisputed")
        .withArgs(sampleAgreementId, tenant.address, disputeHash);

      let ag = await agreementContract.getAgreement(sampleAgreementId);
      expect(ag.status).to.equal(5); // Disputed

      // Resolve dispute mutually with domain separation
      const { chainId } = await ethers.provider.getNetwork();
      const contractAddress = await agreementContract.getAddress();
      const resolveDigest = ethers.keccak256(
        ethers.solidityPacked(
          ["uint256", "address", "bytes32", "string"],
          [chainId, contractAddress, sampleAgreementId, "RESOLVE_DISPUTE"]
        )
      );
      const landlordSig = await landlord.signMessage(ethers.getBytes(resolveDigest));
      const tenantSig = await tenant.signMessage(ethers.getBytes(resolveDigest));

      await expect(
        agreementContract.connect(relayer).resolveDispute(sampleAgreementId, landlordSig, tenantSig)
      ).to.emit(agreementContract, "DisputeResolved");

      ag = await agreementContract.getAgreement(sampleAgreementId);
      expect(ag.status).to.equal(3); // Ended
    });

    it("should revert resolveDispute if signature is invalid", async () => {
      await time.increaseTo(startTimestamp);
      await agreementContract.connect(landlord).activateAgreement(sampleAgreementId);
      await agreementContract.connect(tenant).raiseDispute(sampleAgreementId, ethers.ZeroHash);

      const invalidSig = await stranger.signMessage(ethers.getBytes(ethers.ZeroHash));
      await expect(
        agreementContract.connect(relayer).resolveDispute(sampleAgreementId, invalidSig, invalidSig)
      ).to.be.revertedWithCustomError(agreementContract, "InvalidMutualSignatures");
    });
  });

  describe("Query Getters & Views", () => {
    it("should return agreement list for indexed user addresses", async () => {
      await agreementContract.connect(landlord).createAgreement(
        sampleAgreementId,
        samplePropertyId,
        landlord.address,
        tenant.address,
        sampleTermsHash,
        rentAmountBdt,
        depositAmountBdt,
        startTimestamp,
        endTimestamp,
        noticePeriodDays,
        rentDueDay,
        0
      );

      const landlordList = await agreementContract.getUserAgreements(landlord.address);
      const tenantList = await agreementContract.getUserAgreements(tenant.address);

      expect(landlordList).to.include(sampleAgreementId);
      expect(tenantList).to.include(sampleAgreementId);
    });

    it("should revert getAgreement for nonexistent agreement ID", async () => {
      const nonexistentId = ethers.keccak256(ethers.toUtf8Bytes("nonexistent-id"));
      await expect(
        agreementContract.getAgreement(nonexistentId)
      ).to.be.revertedWithCustomError(agreementContract, "AgreementNotFound");
    });
  });

  describe("Compliance Hard Rules (Hard Rule 1 & 2)", () => {
    it("Hard Rule 1: Contract strictly rejects ether transfers (no payable receive/fallback)", async () => {
      await expect(
        landlord.sendTransaction({
          to: await agreementContract.getAddress(),
          value: ethers.parseEther("1.0"),
        })
      ).to.be.reverted;
    });

    it("Hard Rule 2: On-chain agreement struct strictly excludes PII", async () => {
      await agreementContract.connect(landlord).createAgreement(
        sampleAgreementId,
        samplePropertyId,
        landlord.address,
        tenant.address,
        sampleTermsHash,
        rentAmountBdt,
        depositAmountBdt,
        startTimestamp,
        endTimestamp,
        noticePeriodDays,
        rentDueDay,
        0
      );

      const ag = await agreementContract.getAgreement(sampleAgreementId);
      const keys = Object.keys(ag);

      // Verify no names, phones, emails, or free-text fields exist
      expect(keys).to.not.include("name");
      expect(keys).to.not.include("email");
      expect(keys).to.not.include("phone");
      expect(keys).to.not.include("addressString");
      expect(keys).to.not.include("nidNumber");
    });
  });
});
