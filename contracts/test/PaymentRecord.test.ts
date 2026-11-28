/**
 * Rent_A_Basa - PaymentRecord Smart Contract Comprehensive Test Suite
 * File: contracts/test/PaymentRecord.test.ts
 *
 * Verifies:
 *   - Offline payment recording (Rent, Deposit, DepositRefund, Utility)
 *   - Idempotency and duplicate monthly rent period protection
 *   - Dual counterparty confirmation workflow (direct & ECDSA gasless)
 *   - Dispute workflow and automatic period unlocking for rent corrections
 *   - Hard Rule 1: Zero money movement & ether rejection
 *   - Hard Rule 2: Zero PII on-chain
 */

import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import { AgreementRecord, PaymentRecord } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("PaymentRecord Contract (Phase BC-3)", () => {
  let agreementContract: AgreementRecord;
  let paymentContract: PaymentRecord;
  let owner: SignerWithAddress;
  let relayer: SignerWithAddress;
  let landlord: SignerWithAddress;
  let tenant: SignerWithAddress;
  let stranger: SignerWithAddress;

  const sampleAgreementId = ethers.keccak256(ethers.toUtf8Bytes("agreement-uuid-1001"));
  const samplePropertyId = ethers.keccak256(ethers.toUtf8Bytes("property-uuid-2002"));
  const sampleTermsHash = ethers.keccak256(ethers.toUtf8Bytes("canonical-terms-hash-3003"));
  const rentAmountBdt = 3500000; // 35,000 BDT in Paisa
  const depositAmountBdt = 7000000; // 70,000 BDT in Paisa
  const noticePeriodDays = 60;
  const rentDueDay = 5;

  const samplePaymentId1 = ethers.keccak256(ethers.toUtf8Bytes("payment-receipt-001"));
  const samplePaymentId2 = ethers.keccak256(ethers.toUtf8Bytes("payment-receipt-002"));
  const sampleReceiptHash = ethers.keccak256(ethers.toUtf8Bytes("imagekit-receipt-photo-hash"));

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

    // Deploy PaymentRecord
    const PaymentRecordFactory = await ethers.getContractFactory("PaymentRecord");
    paymentContract = (await PaymentRecordFactory.deploy(
      await agreementContract.getAddress(),
      relayer.address
    )) as PaymentRecord;
    await paymentContract.waitForDeployment();

    // Register active agreement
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

    // Sign agreement
    await agreementContract.connect(landlord).signAgreementDirect(sampleAgreementId);
    await agreementContract.connect(tenant).signAgreementDirect(sampleAgreementId);

    // Fast-forward to startTimestamp and activate
    await time.increaseTo(startTimestamp);
    await agreementContract.connect(relayer).activateAgreement(sampleAgreementId);
  });

  describe("Initialization & Admin Configuration", () => {
    it("should initialize with correct agreement contract and relayer addresses", async () => {
      expect(await paymentContract.agreementContract()).to.equal(await agreementContract.getAddress());
      expect(await paymentContract.relayer()).to.equal(relayer.address);
      expect(await paymentContract.owner()).to.equal(owner.address);
    });

    it("should allow owner to update relayer and agreement contract addresses", async () => {
      await expect(paymentContract.connect(owner).setRelayer(stranger.address))
        .to.emit(paymentContract, "RelayerUpdated")
        .withArgs(relayer.address, stranger.address);

      await expect(paymentContract.connect(owner).setAgreementContract(stranger.address))
        .to.emit(paymentContract, "AgreementContractUpdated")
        .withArgs(await agreementContract.getAddress(), stranger.address);
    });

    it("should revert if zero address is passed to configuration setters", async () => {
      await expect(
        paymentContract.connect(owner).setRelayer(ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(paymentContract, "ZeroAddress");

      await expect(
        paymentContract.connect(owner).setAgreementContract(ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(paymentContract, "ZeroAddress");
    });
  });

  describe("Recording Payments (recordPayment)", () => {
    it("should record a monthly rent payment successfully", async () => {
      const periodMonthYear = 202611; // November 2026

      await expect(
        paymentContract.connect(tenant).recordPayment({
          paymentId: samplePaymentId1,
          agreementId: sampleAgreementId,
          recordType: 0, // Rent
          periodMonthYear,
          amountBdt: rentAmountBdt,
          payerWallet: tenant.address,
          payeeWallet: landlord.address,
          receiptSlipHash: sampleReceiptHash,
        })
      )
        .to.emit(paymentContract, "PaymentRecorded")
        .withArgs(
          samplePaymentId1,
          sampleAgreementId,
          0,
          periodMonthYear,
          rentAmountBdt,
          tenant.address,
          landlord.address,
          sampleReceiptHash
        );

      const payment = await paymentContract.getPayment(samplePaymentId1);
      expect(payment.paymentId).to.equal(samplePaymentId1);
      expect(payment.amountBdt).to.equal(rentAmountBdt);
      expect(payment.status).to.equal(0); // Recorded
      expect(payment.payerWallet).to.equal(tenant.address);
      expect(payment.payeeWallet).to.equal(landlord.address);
      expect(await paymentContract.isRentRecordedForPeriod(sampleAgreementId, periodMonthYear)).to.be.true;
    });

    it("should record advance deposit payment successfully", async () => {
      await expect(
        paymentContract.connect(tenant).recordPayment({
          paymentId: samplePaymentId1,
          agreementId: sampleAgreementId,
          recordType: 1, // Deposit
          periodMonthYear: 0,
          amountBdt: depositAmountBdt,
          payerWallet: tenant.address,
          payeeWallet: landlord.address,
          receiptSlipHash: sampleReceiptHash,
        })
      ).to.emit(paymentContract, "PaymentRecorded");

      const payment = await paymentContract.getPayment(samplePaymentId1);
      expect(payment.recordType).to.equal(1); // Deposit
    });

    it("should prevent duplicate rent recording for the same month and agreement", async () => {
      const periodMonthYear = 202611;

      await paymentContract.connect(tenant).recordPayment({
        paymentId: samplePaymentId1,
        agreementId: sampleAgreementId,
        recordType: 0, // Rent
        periodMonthYear,
        amountBdt: rentAmountBdt,
        payerWallet: tenant.address,
        payeeWallet: landlord.address,
        receiptSlipHash: sampleReceiptHash,
      });

      // Second attempt for same period
      await expect(
        paymentContract.connect(tenant).recordPayment({
          paymentId: samplePaymentId2,
          agreementId: sampleAgreementId,
          recordType: 0, // Rent
          periodMonthYear,
          amountBdt: rentAmountBdt,
          payerWallet: tenant.address,
          payeeWallet: landlord.address,
          receiptSlipHash: sampleReceiptHash,
        })
      ).to.be.revertedWithCustomError(paymentContract, "RentAlreadyRecordedForPeriod");
    });

    it("should revert if paymentId already exists", async () => {
      await paymentContract.connect(tenant).recordPayment({
        paymentId: samplePaymentId1,
        agreementId: sampleAgreementId,
        recordType: 0,
        periodMonthYear: 202611,
        amountBdt: rentAmountBdt,
        payerWallet: tenant.address,
        payeeWallet: landlord.address,
        receiptSlipHash: sampleReceiptHash,
      });

      await expect(
        paymentContract.connect(tenant).recordPayment({
          paymentId: samplePaymentId1, // Duplicate ID
          agreementId: sampleAgreementId,
          recordType: 0,
          periodMonthYear: 202612,
          amountBdt: rentAmountBdt,
          payerWallet: tenant.address,
          payeeWallet: landlord.address,
          receiptSlipHash: sampleReceiptHash,
        })
      ).to.be.revertedWithCustomError(paymentContract, "PaymentAlreadyExists");
    });

    it("should revert on amountBdt equal to 0", async () => {
      await expect(
        paymentContract.connect(tenant).recordPayment({
          paymentId: samplePaymentId1,
          agreementId: sampleAgreementId,
          recordType: 0,
          periodMonthYear: 202611,
          amountBdt: 0, // Invalid amount
          payerWallet: tenant.address,
          payeeWallet: landlord.address,
          receiptSlipHash: sampleReceiptHash,
        })
      ).to.be.revertedWithCustomError(paymentContract, "InvalidAmountZero");
    });

    it("should revert if parties do not match the referenced agreement", async () => {
      await expect(
        paymentContract.connect(relayer).recordPayment({
          paymentId: samplePaymentId1,
          agreementId: sampleAgreementId,
          recordType: 0,
          periodMonthYear: 202611,
          amountBdt: rentAmountBdt,
          payerWallet: stranger.address, // Not in agreement
          payeeWallet: landlord.address,
          receiptSlipHash: sampleReceiptHash,
        })
      ).to.be.revertedWithCustomError(paymentContract, "InvalidAgreementOrParties");
    });

    it("should revert if stranger tries to record payment directly", async () => {
      await expect(
        paymentContract.connect(stranger).recordPayment({
          paymentId: samplePaymentId1,
          agreementId: sampleAgreementId,
          recordType: 0,
          periodMonthYear: 202611,
          amountBdt: rentAmountBdt,
          payerWallet: tenant.address,
          payeeWallet: landlord.address,
          receiptSlipHash: sampleReceiptHash,
        })
      ).to.be.revertedWithCustomError(paymentContract, "NotAuthorized");
    });
  });

  describe("Counterparty Confirmation (confirmPayment & confirmPaymentWithSignature)", () => {
    beforeEach(async () => {
      // Tenant records rent payment
      await paymentContract.connect(tenant).recordPayment({
        paymentId: samplePaymentId1,
        agreementId: sampleAgreementId,
        recordType: 0,
        periodMonthYear: 202611,
        amountBdt: rentAmountBdt,
        payerWallet: tenant.address,
        payeeWallet: landlord.address,
        receiptSlipHash: sampleReceiptHash,
      });
    });

    it("should allow payee (landlord) to confirm payment directly", async () => {
      await expect(paymentContract.connect(landlord).confirmPayment(samplePaymentId1))
        .to.emit(paymentContract, "PaymentConfirmed")
        .withArgs(samplePaymentId1, landlord.address, await time.latest() + 1);

      const payment = await paymentContract.getPayment(samplePaymentId1);
      expect(payment.status).to.equal(1); // Confirmed
      expect(payment.confirmedAt).to.be.greaterThan(0);
      expect(await paymentContract.isPaymentConfirmed(samplePaymentId1)).to.be.true;
    });

    it("should allow gasless confirmation via counterparty signature through relayer", async () => {
      const { chainId } = await ethers.provider.getNetwork();
      const contractAddress = await paymentContract.getAddress();
      const confirmDigest = ethers.keccak256(
        ethers.solidityPacked(
          ["uint256", "address", "bytes32", "string"],
          [chainId, contractAddress, samplePaymentId1, "CONFIRM_PAYMENT"]
        )
      );
      const landlordSignature = await landlord.signMessage(ethers.getBytes(confirmDigest));

      await expect(
        paymentContract.connect(relayer).confirmPaymentWithSignature(samplePaymentId1, landlordSignature)
      )
        .to.emit(paymentContract, "PaymentConfirmed")
        .withArgs(samplePaymentId1, landlord.address, await time.latest() + 1);

      expect(await paymentContract.isPaymentConfirmed(samplePaymentId1)).to.be.true;
    });

    it("should revert if unauthorized party attempts direct confirmation", async () => {
      await expect(
        paymentContract.connect(stranger).confirmPayment(samplePaymentId1)
      ).to.be.revertedWithCustomError(paymentContract, "UnauthorizedConfirmParty");
    });

    it("should revert if stranger signature is submitted for confirmation", async () => {
      const { chainId } = await ethers.provider.getNetwork();
      const contractAddress = await paymentContract.getAddress();
      const confirmDigest = ethers.keccak256(
        ethers.solidityPacked(
          ["uint256", "address", "bytes32", "string"],
          [chainId, contractAddress, samplePaymentId1, "CONFIRM_PAYMENT"]
        )
      );
      const strangerSignature = await stranger.signMessage(ethers.getBytes(confirmDigest));

      await expect(
        paymentContract.connect(relayer).confirmPaymentWithSignature(samplePaymentId1, strangerSignature)
      ).to.be.revertedWithCustomError(paymentContract, "UnauthorizedConfirmParty");
    });
  });

  describe("Dispute Handling & Period Unlocking (disputePayment)", () => {
    const periodMonthYear = 202611;
    const reasonHash = ethers.keccak256(ethers.toUtf8Bytes("bKash transaction ID not found"));

    beforeEach(async () => {
      await paymentContract.connect(tenant).recordPayment({
        paymentId: samplePaymentId1,
        agreementId: sampleAgreementId,
        recordType: 0,
        periodMonthYear,
        amountBdt: rentAmountBdt,
        payerWallet: tenant.address,
        payeeWallet: landlord.address,
        receiptSlipHash: sampleReceiptHash,
      });
    });

    it("should allow counterparty to dispute payment and unlock rent period for re-submission", async () => {
      await expect(paymentContract.connect(landlord).disputePayment(samplePaymentId1, reasonHash))
        .to.emit(paymentContract, "PaymentDisputed")
        .withArgs(samplePaymentId1, landlord.address, reasonHash, await time.latest() + 1);

      const payment = await paymentContract.getPayment(samplePaymentId1);
      expect(payment.status).to.equal(2); // Disputed
      expect(payment.disputedAt).to.be.greaterThan(0);

      // Period is unlocked
      expect(await paymentContract.isRentRecordedForPeriod(sampleAgreementId, periodMonthYear)).to.be.false;

      // Tenant can now record corrected payment for same period
      await expect(
        paymentContract.connect(tenant).recordPayment({
          paymentId: samplePaymentId2,
          agreementId: sampleAgreementId,
          recordType: 0,
          periodMonthYear,
          amountBdt: rentAmountBdt,
          payerWallet: tenant.address,
          payeeWallet: landlord.address,
          receiptSlipHash: sampleReceiptHash,
        })
      ).to.emit(paymentContract, "PaymentRecorded");
    });

    it("should support gasless dispute via counterparty signature", async () => {
      const { chainId } = await ethers.provider.getNetwork();
      const contractAddress = await paymentContract.getAddress();
      const disputeDigest = ethers.keccak256(
        ethers.solidityPacked(
          ["uint256", "address", "bytes32", "bytes32", "string"],
          [chainId, contractAddress, samplePaymentId1, reasonHash, "DISPUTE_PAYMENT"]
        )
      );
      const landlordSignature = await landlord.signMessage(ethers.getBytes(disputeDigest));

      await expect(
        paymentContract.connect(relayer).disputePaymentWithSignature(samplePaymentId1, reasonHash, landlordSignature)
      ).to.emit(paymentContract, "PaymentDisputed");

      const payment = await paymentContract.getPayment(samplePaymentId1);
      expect(payment.status).to.equal(2); // Disputed
    });

    it("should revert dispute from non-counterparty", async () => {
      await expect(
        paymentContract.connect(stranger).disputePayment(samplePaymentId1, reasonHash)
      ).to.be.revertedWithCustomError(paymentContract, "UnauthorizedDisputeParty");
    });
  });

  describe("Query Getters & Views", () => {
    it("should return agreement payment history and user index", async () => {
      await paymentContract.connect(tenant).recordPayment({
        paymentId: samplePaymentId1,
        agreementId: sampleAgreementId,
        recordType: 0,
        periodMonthYear: 202611,
        amountBdt: rentAmountBdt,
        payerWallet: tenant.address,
        payeeWallet: landlord.address,
        receiptSlipHash: sampleReceiptHash,
      });

      const agreementPayments = await paymentContract.getAgreementPayments(sampleAgreementId);
      expect(agreementPayments).to.include(samplePaymentId1);

      const tenantPayments = await paymentContract.getUserPayments(tenant.address);
      const landlordPayments = await paymentContract.getUserPayments(landlord.address);
      expect(tenantPayments).to.include(samplePaymentId1);
      expect(landlordPayments).to.include(samplePaymentId1);
    });

    it("should revert getPayment on nonexistent paymentId", async () => {
      const nonexistent = ethers.keccak256(ethers.toUtf8Bytes("nonexistent-payment"));
      await expect(
        paymentContract.getPayment(nonexistent)
      ).to.be.revertedWithCustomError(paymentContract, "PaymentNotFound");
    });
  });

  describe("Hard Rule 1 & 2 Compliance", () => {
    it("Hard Rule 1: PaymentRecord contract strictly rejects direct ether transfers", async () => {
      await expect(
        landlord.sendTransaction({
          to: await paymentContract.getAddress(),
          value: ethers.parseEther("1.0"),
        })
      ).to.be.reverted;
    });

    it("Hard Rule 2: PaymentEntry struct strictly contains zero personal identity data", async () => {
      await paymentContract.connect(tenant).recordPayment({
        paymentId: samplePaymentId1,
        agreementId: sampleAgreementId,
        recordType: 0,
        periodMonthYear: 202611,
        amountBdt: rentAmountBdt,
        payerWallet: tenant.address,
        payeeWallet: landlord.address,
        receiptSlipHash: sampleReceiptHash,
      });

      const payment = await paymentContract.getPayment(samplePaymentId1);
      const keys = Object.keys(payment);

      expect(keys).to.not.include("name");
      expect(keys).to.not.include("email");
      expect(keys).to.not.include("phone");
      expect(keys).to.not.include("bKashNumber");
      expect(keys).to.not.include("bankAccount");
    });
  });
});
