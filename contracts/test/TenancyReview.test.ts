/**
 * Rent_A_Basa - TenancyReview Smart Contract Comprehensive Test Suite
 * File: contracts/test/TenancyReview.test.ts
 *
 * Verifies:
 *   - Direct review submission by verified tenancy participants (tenant & landlord)
 *   - Concluded tenancy precondition enforcement (Ended and Terminated only)
 *   - Gasless meta-transaction review submission via ECDSA signatures
 *   - Rating bounds enforcement (1 <= rating <= 5)
 *   - Single review per party per agreement (duplicate review prevention)
 *   - Administrative revocation with exclusion from trust score calculations
 *   - Hard Rule 1: Zero money movement & ether rejection
 *   - Hard Rule 2: Zero PII on-chain (strictly numeric rating 1..5 and content hash)
 */

import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import { AgreementRecord, TenancyReview } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("TenancyReview Contract (Phase BC-4)", () => {
  let agreementContract: AgreementRecord;
  let reviewContract: TenancyReview;
  let owner: SignerWithAddress;
  let relayer: SignerWithAddress;
  let landlord: SignerWithAddress;
  let tenant: SignerWithAddress;
  let stranger: SignerWithAddress;

  const sampleAgreementId = ethers.keccak256(ethers.toUtf8Bytes("agreement-uuid-1001"));
  const sampleAgreementId2 = ethers.keccak256(ethers.toUtf8Bytes("agreement-uuid-2002"));
  const samplePropertyId = ethers.keccak256(ethers.toUtf8Bytes("property-uuid-3003"));
  const sampleTermsHash = ethers.keccak256(ethers.toUtf8Bytes("canonical-terms-hash-4004"));
  const rentAmountBdt = 3500000; // 35,000 BDT in Paisa
  const depositAmountBdt = 7000000; // 70,000 BDT in Paisa
  const noticePeriodDays = 60;
  const rentDueDay = 5;

  const sampleReviewId1 = ethers.keccak256(ethers.toUtf8Bytes("review-uuid-001"));
  const sampleReviewId2 = ethers.keccak256(ethers.toUtf8Bytes("review-uuid-002"));
  const sampleReviewId3 = ethers.keccak256(ethers.toUtf8Bytes("review-uuid-003"));
  const sampleContentHash1 = ethers.keccak256(ethers.toUtf8Bytes("positive-tenant-review-hash"));
  const sampleContentHash2 = ethers.keccak256(ethers.toUtf8Bytes("fair-landlord-review-hash"));
  const sampleContentHash3 = ethers.keccak256(ethers.toUtf8Bytes("terminated-tenancy-review-hash"));
  const sampleRevocationReason = ethers.keccak256(ethers.toUtf8Bytes("defamatory-allegations-verified"));

  let startTimestamp: number;
  let endTimestamp: number;

  beforeEach(async () => {
    [owner, relayer, landlord, tenant, stranger] = await ethers.getSigners();

    const currentBlockTime = await time.latest();
    startTimestamp = currentBlockTime + 100;
    endTimestamp = startTimestamp + 365 * 24 * 3600;

    // Deploy AgreementRecord
    const AgreementRecordFactory = await ethers.getContractFactory("AgreementRecord");
    agreementContract = (await AgreementRecordFactory.deploy(relayer.address)) as AgreementRecord;
    await agreementContract.waitForDeployment();

    // Deploy TenancyReview
    const TenancyReviewFactory = await ethers.getContractFactory("TenancyReview");
    reviewContract = (await TenancyReviewFactory.deploy(
      await agreementContract.getAddress(),
      relayer.address
    )) as TenancyReview;
    await reviewContract.waitForDeployment();

    // Create primary agreement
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
      0 // FixedTermTenancy
    );
  });

  describe("Initialization & Admin Configuration", () => {
    it("should initialize with correct owner, relayer, and agreement contract", async () => {
      expect(await reviewContract.owner()).to.equal(owner.address);
      expect(await reviewContract.relayer()).to.equal(relayer.address);
      expect(await reviewContract.agreementContract()).to.equal(await agreementContract.getAddress());
    });

    it("should revert if initialized with zero addresses in constructor", async () => {
      const TenancyReviewFactory = await ethers.getContractFactory("TenancyReview");

      await expect(
        TenancyReviewFactory.deploy(ethers.ZeroAddress, relayer.address)
      ).to.be.revertedWithCustomError(reviewContract, "ZeroAddress");

      await expect(
        TenancyReviewFactory.deploy(await agreementContract.getAddress(), ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(reviewContract, "ZeroAddress");
    });

    it("should allow owner to update agreement contract and relayer addresses", async () => {
      await expect(reviewContract.connect(owner).setAgreementContract(stranger.address))
        .to.emit(reviewContract, "AgreementContractUpdated")
        .withArgs(await agreementContract.getAddress(), stranger.address);

      expect(await reviewContract.agreementContract()).to.equal(stranger.address);

      await expect(reviewContract.connect(owner).setRelayer(stranger.address))
        .to.emit(reviewContract, "RelayerUpdated")
        .withArgs(relayer.address, stranger.address);

      expect(await reviewContract.relayer()).to.equal(stranger.address);
    });

    it("should revert if non-owner attempts admin configuration updates", async () => {
      await expect(
        reviewContract.connect(stranger).setAgreementContract(stranger.address)
      ).to.be.revertedWithCustomError(reviewContract, "OwnableUnauthorizedAccount");

      await expect(
        reviewContract.connect(stranger).setRelayer(stranger.address)
      ).to.be.revertedWithCustomError(reviewContract, "OwnableUnauthorizedAccount");
    });

    it("should revert if zero address is passed to admin configuration setters", async () => {
      await expect(
        reviewContract.connect(owner).setAgreementContract(ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(reviewContract, "ZeroAddress");

      await expect(
        reviewContract.connect(owner).setRelayer(ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(reviewContract, "ZeroAddress");
    });
  });

  describe("Precondition Validations for Review Submission", () => {
    it("should revert if reviewId or reviewContentHash is zero bytes", async () => {
      await expect(
        reviewContract.connect(tenant).submitReview(ethers.ZeroHash, sampleAgreementId, 5, sampleContentHash1)
      ).to.be.revertedWithCustomError(reviewContract, "InvalidHash");

      await expect(
        reviewContract.connect(tenant).submitReview(sampleReviewId1, sampleAgreementId, 5, ethers.ZeroHash)
      ).to.be.revertedWithCustomError(reviewContract, "InvalidHash");
    });

    it("should revert if rating is outside valid bounds (1 to 5)", async () => {
      await expect(
        reviewContract.connect(tenant).submitReview(sampleReviewId1, sampleAgreementId, 0, sampleContentHash1)
      ).to.be.revertedWithCustomError(reviewContract, "InvalidRating");

      await expect(
        reviewContract.connect(tenant).submitReview(sampleReviewId1, sampleAgreementId, 6, sampleContentHash1)
      ).to.be.revertedWithCustomError(reviewContract, "InvalidRating");
    });

    it("should revert if agreement is still in Draft state", async () => {
      await expect(
        reviewContract.connect(tenant).submitReview(sampleReviewId1, sampleAgreementId, 5, sampleContentHash1)
      ).to.be.revertedWithCustomError(reviewContract, "TenancyNotEnded");
    });

    it("should revert if agreement is in Signed state but not concluded", async () => {
      await agreementContract.connect(landlord).signAgreementDirect(sampleAgreementId);
      await agreementContract.connect(tenant).signAgreementDirect(sampleAgreementId);

      await expect(
        reviewContract.connect(tenant).submitReview(sampleReviewId1, sampleAgreementId, 5, sampleContentHash1)
      ).to.be.revertedWithCustomError(reviewContract, "TenancyNotEnded");
    });

    it("should revert if agreement is Active but not yet ended", async () => {
      await agreementContract.connect(landlord).signAgreementDirect(sampleAgreementId);
      await agreementContract.connect(tenant).signAgreementDirect(sampleAgreementId);

      await time.increaseTo(startTimestamp);
      await agreementContract.connect(relayer).activateAgreement(sampleAgreementId);

      await expect(
        reviewContract.connect(tenant).submitReview(sampleReviewId1, sampleAgreementId, 5, sampleContentHash1)
      ).to.be.revertedWithCustomError(reviewContract, "TenancyNotEnded");
    });

    it("should revert if reviewer is not a party to the agreement", async () => {
      // Conclude agreement properly
      await agreementContract.connect(landlord).signAgreementDirect(sampleAgreementId);
      await agreementContract.connect(tenant).signAgreementDirect(sampleAgreementId);
      await time.increaseTo(startTimestamp);
      await agreementContract.connect(relayer).activateAgreement(sampleAgreementId);
      await time.increaseTo(endTimestamp);
      await agreementContract.connect(relayer).concludeAgreement(sampleAgreementId);

      await expect(
        reviewContract.connect(stranger).submitReview(sampleReviewId1, sampleAgreementId, 5, sampleContentHash1)
      ).to.be.revertedWithCustomError(reviewContract, "UnauthorizedReviewer");
    });
  });

  describe("Direct Review Submission (submitReview)", () => {
    beforeEach(async () => {
      // Transition agreement to Ended state
      await agreementContract.connect(landlord).signAgreementDirect(sampleAgreementId);
      await agreementContract.connect(tenant).signAgreementDirect(sampleAgreementId);
      await time.increaseTo(startTimestamp);
      await agreementContract.connect(relayer).activateAgreement(sampleAgreementId);
      await time.increaseTo(endTimestamp);
      await agreementContract.connect(relayer).concludeAgreement(sampleAgreementId);
    });

    it("should allow tenant to review landlord upon tenancy conclusion", async () => {
      await expect(
        reviewContract.connect(tenant).submitReview(
          sampleReviewId1,
          sampleAgreementId,
          5,
          sampleContentHash1
        )
      )
        .to.emit(reviewContract, "ReviewSubmitted")
        .withArgs(
          sampleReviewId1,
          sampleAgreementId,
          tenant.address,
          landlord.address,
          5,
          sampleContentHash1
        );

      const review = await reviewContract.getReview(sampleReviewId1);
      expect(review.reviewId).to.equal(sampleReviewId1);
      expect(review.agreementId).to.equal(sampleAgreementId);
      expect(review.reviewerWallet).to.equal(tenant.address);
      expect(review.targetWallet).to.equal(landlord.address);
      expect(review.rating).to.equal(5);
      expect(review.reviewContentHash).to.equal(sampleContentHash1);
      expect(review.isRevoked).to.be.false;
      expect(review.createdAt).to.be.greaterThan(0);

      expect(await reviewContract.hasReviewed(sampleAgreementId, tenant.address)).to.be.true;
      expect(await reviewContract.hasReviewed(sampleAgreementId, landlord.address)).to.be.false;

      const agreementReviews = await reviewContract.getAgreementReviews(sampleAgreementId);
      expect(agreementReviews).to.deep.equal([sampleReviewId1]);

      const landlordTargetReviews = await reviewContract.getUserTargetReviews(landlord.address);
      expect(landlordTargetReviews).to.deep.equal([sampleReviewId1]);
    });

    it("should allow landlord to review tenant upon tenancy conclusion", async () => {
      await expect(
        reviewContract.connect(landlord).submitReview(
          sampleReviewId2,
          sampleAgreementId,
          4,
          sampleContentHash2
        )
      )
        .to.emit(reviewContract, "ReviewSubmitted")
        .withArgs(
          sampleReviewId2,
          sampleAgreementId,
          landlord.address,
          tenant.address,
          4,
          sampleContentHash2
        );

      const review = await reviewContract.getReview(sampleReviewId2);
      expect(review.reviewerWallet).to.equal(landlord.address);
      expect(review.targetWallet).to.equal(tenant.address);
      expect(review.rating).to.equal(4);

      expect(await reviewContract.hasReviewed(sampleAgreementId, landlord.address)).to.be.true;
    });

    it("should revert if a party attempts to submit duplicate reviews for the same tenancy", async () => {
      await reviewContract.connect(tenant).submitReview(
        sampleReviewId1,
        sampleAgreementId,
        5,
        sampleContentHash1
      );

      const anotherReviewId = ethers.keccak256(ethers.toUtf8Bytes("another-review-uuid"));
      await expect(
        reviewContract.connect(tenant).submitReview(
          anotherReviewId,
          sampleAgreementId,
          4,
          sampleContentHash2
        )
      ).to.be.revertedWithCustomError(reviewContract, "DuplicateReview");
    });

    it("should revert if reviewId already exists globally", async () => {
      await reviewContract.connect(tenant).submitReview(
        sampleReviewId1,
        sampleAgreementId,
        5,
        sampleContentHash1
      );

      await expect(
        reviewContract.connect(landlord).submitReview(
          sampleReviewId1, // Reusing existing ID
          sampleAgreementId,
          4,
          sampleContentHash2
        )
      ).to.be.revertedWithCustomError(reviewContract, "ReviewAlreadyExists");
    });
  });

  describe("Mutual Reviews on Terminated Tenancy", () => {
    beforeEach(async () => {
      // Create and activate second agreement
      await agreementContract.connect(landlord).createAgreement(
        sampleAgreementId2,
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

      await agreementContract.connect(landlord).signAgreementDirect(sampleAgreementId2);
      await agreementContract.connect(tenant).signAgreementDirect(sampleAgreementId2);
      await time.increaseTo(startTimestamp);
      await agreementContract.connect(relayer).activateAgreement(sampleAgreementId2);

      // Terminate agreement mutually
      const { chainId } = await ethers.provider.getNetwork();
      const agreementAddr = await agreementContract.getAddress();
      const terminateDigest = ethers.keccak256(
        ethers.solidityPacked(
          ["uint256", "address", "bytes32", "string"],
          [chainId, agreementAddr, sampleAgreementId2, "TERMINATE_AGREEMENT"]
        )
      );
      const landlordSig = await landlord.signMessage(ethers.getBytes(terminateDigest));
      const tenantSig = await tenant.signMessage(ethers.getBytes(terminateDigest));

      await agreementContract.connect(relayer).terminateAgreementMutual(
        sampleAgreementId2,
        landlordSig,
        tenantSig
      );
    });

    it("should allow both parties to review each other on a prematurely Terminated tenancy", async () => {
      await reviewContract.connect(tenant).submitReview(
        sampleReviewId1,
        sampleAgreementId2,
        4,
        sampleContentHash1
      );

      await reviewContract.connect(landlord).submitReview(
        sampleReviewId2,
        sampleAgreementId2,
        3,
        sampleContentHash2
      );

      expect(await reviewContract.hasReviewed(sampleAgreementId2, tenant.address)).to.be.true;
      expect(await reviewContract.hasReviewed(sampleAgreementId2, landlord.address)).to.be.true;

      const reviews = await reviewContract.getAgreementReviews(sampleAgreementId2);
      expect(reviews.length).to.equal(2);
    });
  });

  describe("Gasless Review Submission via ECDSA Signature (submitReviewWithSignature)", () => {
    beforeEach(async () => {
      // Conclude agreement
      await agreementContract.connect(landlord).signAgreementDirect(sampleAgreementId);
      await agreementContract.connect(tenant).signAgreementDirect(sampleAgreementId);
      await time.increaseTo(startTimestamp);
      await agreementContract.connect(relayer).activateAgreement(sampleAgreementId);
      await time.increaseTo(endTimestamp);
      await agreementContract.connect(relayer).concludeAgreement(sampleAgreementId);
    });

    it("should allow platform relayer to submit review with valid tenant signature", async () => {
      const { chainId } = await ethers.provider.getNetwork();
      const reviewAddr = await reviewContract.getAddress();
      const digest = ethers.keccak256(
        ethers.solidityPacked(
          ["uint256", "address", "bytes32", "bytes32", "uint8", "bytes32", "string"],
          [chainId, reviewAddr, sampleReviewId1, sampleAgreementId, 5, sampleContentHash1, "SUBMIT_REVIEW"]
        )
      );
      const tenantSignature = await tenant.signMessage(ethers.getBytes(digest));

      await expect(
        reviewContract.connect(relayer).submitReviewWithSignature(
          sampleReviewId1,
          sampleAgreementId,
          5,
          sampleContentHash1,
          tenantSignature
        )
      )
        .to.emit(reviewContract, "ReviewSubmitted")
        .withArgs(
          sampleReviewId1,
          sampleAgreementId,
          tenant.address,
          landlord.address,
          5,
          sampleContentHash1
        );

      const review = await reviewContract.getReview(sampleReviewId1);
      expect(review.reviewerWallet).to.equal(tenant.address);
      expect(review.targetWallet).to.equal(landlord.address);
    });

    it("should revert if signature is forged or signed by an unauthorized stranger", async () => {
      const { chainId } = await ethers.provider.getNetwork();
      const reviewAddr = await reviewContract.getAddress();
      const digest = ethers.keccak256(
        ethers.solidityPacked(
          ["uint256", "address", "bytes32", "bytes32", "uint8", "bytes32", "string"],
          [chainId, reviewAddr, sampleReviewId1, sampleAgreementId, 5, sampleContentHash1, "SUBMIT_REVIEW"]
        )
      );
      const strangerSignature = await stranger.signMessage(ethers.getBytes(digest));

      await expect(
        reviewContract.connect(relayer).submitReviewWithSignature(
          sampleReviewId1,
          sampleAgreementId,
          5,
          sampleContentHash1,
          strangerSignature
        )
      ).to.be.revertedWithCustomError(reviewContract, "UnauthorizedReviewer");
    });

    it("should revert if signature parameters are tampered with (e.g. rating altered)", async () => {
      const { chainId } = await ethers.provider.getNetwork();
      const reviewAddr = await reviewContract.getAddress();
      const digest = ethers.keccak256(
        ethers.solidityPacked(
          ["uint256", "address", "bytes32", "bytes32", "uint8", "bytes32", "string"],
          [chainId, reviewAddr, sampleReviewId1, sampleAgreementId, 5, sampleContentHash1, "SUBMIT_REVIEW"]
        )
      );
      const tenantSignature = await tenant.signMessage(ethers.getBytes(digest));

      // Relayer attempts to submit rating of 4 instead of signed 5
      await expect(
        reviewContract.connect(relayer).submitReviewWithSignature(
          sampleReviewId1,
          sampleAgreementId,
          4, // Tampered
          sampleContentHash1,
          tenantSignature
        )
      ).to.be.revertedWithCustomError(reviewContract, "UnauthorizedReviewer");
    });
  });

  describe("Administrative Revocation (revokeReview)", () => {
    beforeEach(async () => {
      // Conclude agreement and submit a review
      await agreementContract.connect(landlord).signAgreementDirect(sampleAgreementId);
      await agreementContract.connect(tenant).signAgreementDirect(sampleAgreementId);
      await time.increaseTo(startTimestamp);
      await agreementContract.connect(relayer).activateAgreement(sampleAgreementId);
      await time.increaseTo(endTimestamp);
      await agreementContract.connect(relayer).concludeAgreement(sampleAgreementId);

      await reviewContract.connect(tenant).submitReview(
        sampleReviewId1,
        sampleAgreementId,
        1,
        sampleContentHash1
      );
    });

    it("should allow contract owner to revoke a review for verified defamatory content", async () => {
      await expect(
        reviewContract.connect(owner).revokeReview(sampleReviewId1, sampleRevocationReason)
      )
        .to.emit(reviewContract, "ReviewRevoked")
        .withArgs(
          sampleReviewId1,
          sampleAgreementId,
          sampleRevocationReason,
          await time.latest() + 1
        );

      const review = await reviewContract.getReview(sampleReviewId1);
      expect(review.isRevoked).to.be.true;
    });

    it("should revert if non-owner attempts to revoke a review", async () => {
      await expect(
        reviewContract.connect(stranger).revokeReview(sampleReviewId1, sampleRevocationReason)
      ).to.be.revertedWithCustomError(reviewContract, "OwnableUnauthorizedAccount");
    });

    it("should revert if revoking a nonexistent review", async () => {
      const nonexistentId = ethers.keccak256(ethers.toUtf8Bytes("nonexistent-review-id"));
      await expect(
        reviewContract.connect(owner).revokeReview(nonexistentId, sampleRevocationReason)
      ).to.be.revertedWithCustomError(reviewContract, "ReviewNotFound");
    });

    it("should revert if revoking an already revoked review", async () => {
      await reviewContract.connect(owner).revokeReview(sampleReviewId1, sampleRevocationReason);

      await expect(
        reviewContract.connect(owner).revokeReview(sampleReviewId1, sampleRevocationReason)
      ).to.be.revertedWithCustomError(reviewContract, "ReviewAlreadyRevoked");
    });
  });

  describe("Trust Score Calculation (calculateTrustScore) & View Helpers", () => {
    beforeEach(async () => {
      // Conclude agreement
      await agreementContract.connect(landlord).signAgreementDirect(sampleAgreementId);
      await agreementContract.connect(tenant).signAgreementDirect(sampleAgreementId);
      await time.increaseTo(startTimestamp);
      await agreementContract.connect(relayer).activateAgreement(sampleAgreementId);
      await time.increaseTo(endTimestamp);
      await agreementContract.connect(relayer).concludeAgreement(sampleAgreementId);
    });

    it("should return (0, 0) for a user with no submitted reviews", async () => {
      const [count, totalPoints] = await reviewContract.calculateTrustScore(landlord.address);
      expect(count).to.equal(0);
      expect(totalPoints).to.equal(0);
    });

    it("should calculate correct aggregate points and count for target user", async () => {
      // Tenant reviews landlord with rating 5
      await reviewContract.connect(tenant).submitReview(
        sampleReviewId1,
        sampleAgreementId,
        5,
        sampleContentHash1
      );

      let [count, totalPoints] = await reviewContract.calculateTrustScore(landlord.address);
      expect(count).to.equal(1);
      expect(totalPoints).to.equal(5);

      // Create a second ended tenancy for landlord with another tenant (stranger)
      const agreementId3 = ethers.keccak256(ethers.toUtf8Bytes("agreement-uuid-3003"));
      await agreementContract.connect(landlord).createAgreement(
        agreementId3,
        samplePropertyId,
        landlord.address,
        stranger.address,
        sampleTermsHash,
        rentAmountBdt,
        depositAmountBdt,
        startTimestamp,
        endTimestamp,
        noticePeriodDays,
        rentDueDay,
        0
      );
      await agreementContract.connect(landlord).signAgreementDirect(agreementId3);
      await agreementContract.connect(stranger).signAgreementDirect(agreementId3);
      await agreementContract.connect(relayer).activateAgreement(agreementId3);
      await agreementContract.connect(relayer).concludeAgreement(agreementId3);

      // Second tenant reviews landlord with rating 4
      await reviewContract.connect(stranger).submitReview(
        sampleReviewId3,
        agreementId3,
        4,
        sampleContentHash3
      );

      [count, totalPoints] = await reviewContract.calculateTrustScore(landlord.address);
      expect(count).to.equal(2);
      expect(totalPoints).to.equal(9); // 5 + 4
    });

    it("should exclude revoked reviews from trust score calculations", async () => {
      // Tenant reviews landlord with rating 1
      await reviewContract.connect(tenant).submitReview(
        sampleReviewId1,
        sampleAgreementId,
        1,
        sampleContentHash1
      );

      // Owner revokes defamatory review
      await reviewContract.connect(owner).revokeReview(sampleReviewId1, sampleRevocationReason);

      const [count, totalPoints] = await reviewContract.calculateTrustScore(landlord.address);
      expect(count).to.equal(0);
      expect(totalPoints).to.equal(0);
    });

    it("should revert getReview when called with nonexistent reviewId", async () => {
      const nonexistentId = ethers.keccak256(ethers.toUtf8Bytes("nonexistent-review-id"));
      await expect(
        reviewContract.getReview(nonexistentId)
      ).to.be.revertedWithCustomError(reviewContract, "ReviewNotFound");
    });
  });

  describe("Hard Rule 1 & 2 Compliance", () => {
    it("Hard Rule 1: TenancyReview contract strictly rejects direct ether transfers", async () => {
      await expect(
        tenant.sendTransaction({
          to: await reviewContract.getAddress(),
          value: ethers.parseEther("1.0"),
        })
      ).to.be.reverted;
    });

    it("Hard Rule 2: ReviewEntry struct strictly contains zero personal identity data", async () => {
      // Conclude agreement and submit review
      await agreementContract.connect(landlord).signAgreementDirect(sampleAgreementId);
      await agreementContract.connect(tenant).signAgreementDirect(sampleAgreementId);
      await time.increaseTo(startTimestamp);
      await agreementContract.connect(relayer).activateAgreement(sampleAgreementId);
      await time.increaseTo(endTimestamp);
      await agreementContract.connect(relayer).concludeAgreement(sampleAgreementId);

      await reviewContract.connect(tenant).submitReview(
        sampleReviewId1,
        sampleAgreementId,
        5,
        sampleContentHash1
      );

      const review = await reviewContract.getReview(sampleReviewId1);
      const keys = Object.keys(review);

      expect(keys).to.not.include("name");
      expect(keys).to.not.include("email");
      expect(keys).to.not.include("phone");
      expect(keys).to.not.include("comments");
      expect(keys).to.not.include("reviewText");
      expect(keys).to.not.include("propertyAddress");
    });
  });
});
