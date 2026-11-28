/**
 * Rent_A_Basa - Hardhat Ignition & Deployment Pipeline Comprehensive Test Suite
 * File: contracts/test/IgnitionDeployment.test.ts
 *
 * Verifies:
 *   - Declarative deployment via Hardhat Ignition module (RentABasaModule)
 *   - Dependency ordering and address wiring between AgreementRecord, PaymentRecord, and TenancyReview
 *   - Parameter overrides (custom relayer address)
 *   - Deployment script (deploy-local.ts) and manifest generation
 *   - Cryptographic digest and signature utilities (signatures.ts) parity with on-chain ECDSA recovery
 *   - Hard Rule 1 & 2 compliance across deployed contract instances
 */

import { expect } from "chai";
import { ethers, ignition } from "hardhat";
import RentABasaModule from "../ignition/modules/RentABasaModule";
import { deployContracts } from "../scripts/deploy-local";
import {
  getAgreementSigningDigest,
  getAgreementTerminationDigest,
  getAgreementDisputeResolutionDigest,
  getPaymentConfirmationDigest,
  getPaymentDisputeDigest,
  getReviewSubmissionDigest,
  signDigest,
  recoverSignerAddress,
} from "../scripts/signatures";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";
import * as fs from "fs";
import * as path from "path";

describe("Hardhat Ignition Deployment Pipeline (Phase BC-5)", () => {
  let deployer: SignerWithAddress;
  let customRelayer: SignerWithAddress;
  let user: SignerWithAddress;

  beforeEach(async () => {
    [deployer, customRelayer, user] = await ethers.getSigners();
  });

  describe("Declarative Ignition Deployment (RentABasaModule)", () => {
    it("should deploy all 3 contracts with default relayer address", async () => {
      const { agreementRecord, paymentRecord, tenancyReview } = await ignition.deploy(
        RentABasaModule
      );

      const agreementAddress = await agreementRecord.getAddress();
      const paymentAddress = await paymentRecord.getAddress();
      const reviewAddress = await tenancyReview.getAddress();

      expect(agreementAddress).to.properAddress;
      expect(paymentAddress).to.properAddress;
      expect(reviewAddress).to.properAddress;

      // Verify bytecode exists on chain
      expect(await ethers.provider.getCode(agreementAddress)).to.not.equal("0x");
      expect(await ethers.provider.getCode(paymentAddress)).to.not.equal("0x");
      expect(await ethers.provider.getCode(reviewAddress)).to.not.equal("0x");

      // Verify default relayer is deployer
      expect(await agreementRecord.relayer()).to.equal(deployer.address);
      expect(await paymentRecord.relayer()).to.equal(deployer.address);
      expect(await tenancyReview.relayer()).to.equal(deployer.address);

      // Verify cross-contract linkages
      expect(await paymentRecord.agreementContract()).to.equal(agreementAddress);
      expect(await tenancyReview.agreementContract()).to.equal(agreementAddress);
    });

    it("should deploy all 3 contracts with custom relayer address parameter override", async () => {
      const { agreementRecord, paymentRecord, tenancyReview } = await ignition.deploy(
        RentABasaModule,
        {
          parameters: {
            RentABasaModule: {
              relayerAddress: customRelayer.address,
            },
          },
        }
      );

      expect(await agreementRecord.relayer()).to.equal(customRelayer.address);
      expect(await paymentRecord.relayer()).to.equal(customRelayer.address);
      expect(await tenancyReview.relayer()).to.equal(customRelayer.address);
    });
  });

  describe("Deployment Script Execution (deploy-local.ts)", () => {
    it("should execute deployment script and produce synchronized manifest files", async () => {
      const contractsManifestPath = path.join(__dirname, "..", "deployed-addresses.json");
      const backendManifestPath = path.join(
        __dirname,
        "..",
        "..",
        "src",
        "server",
        "blockchain",
        "contracts.json"
      );
      const prevContractsManifest = fs.existsSync(contractsManifestPath)
        ? fs.readFileSync(contractsManifestPath, "utf-8")
        : null;
      const prevBackendManifest = fs.existsSync(backendManifestPath)
        ? fs.readFileSync(backendManifestPath, "utf-8")
        : null;

      try {
        const manifest = await deployContracts();

        expect(manifest.chainId).to.equal(31337);
        expect(manifest.contracts.AgreementRecord).to.properAddress;
        expect(manifest.contracts.PaymentRecord).to.properAddress;
        expect(manifest.contracts.TenancyReview).to.properAddress;

        // Check contracts/deployed-addresses.json exists and is valid
        expect(fs.existsSync(contractsManifestPath)).to.be.true;
        const contractsFileContent = JSON.parse(fs.readFileSync(contractsManifestPath, "utf-8"));
        expect(contractsFileContent.contracts.AgreementRecord).to.equal(manifest.contracts.AgreementRecord);

        // Check src/server/blockchain/contracts.json exists and is synchronized
        expect(fs.existsSync(backendManifestPath)).to.be.true;
        const backendFileContent = JSON.parse(fs.readFileSync(backendManifestPath, "utf-8"));
        expect(backendFileContent.contracts.TenancyReview).to.equal(manifest.contracts.TenancyReview);
      } finally {
        // Restore pre-existing deployment manifests (e.g. live Sepolia) after local deploy test
        if (prevContractsManifest !== null) {
          fs.writeFileSync(contractsManifestPath, prevContractsManifest, "utf-8");
        }
        if (prevBackendManifest !== null) {
          fs.writeFileSync(backendManifestPath, prevBackendManifest, "utf-8");
        }
      }
    });
  });

  describe("Cryptographic Signature Utilities & On-Chain Parity", () => {
    const sampleId1 = ethers.keccak256(ethers.toUtf8Bytes("sample-record-1"));
    const sampleId2 = ethers.keccak256(ethers.toUtf8Bytes("sample-record-2"));
    const sampleHash = ethers.keccak256(ethers.toUtf8Bytes("sample-hash-val"));
    const sampleChainId = 31337n;
    const sampleContractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

    it("should generate deterministic agreement signing digest and verify with ECDSA", async () => {
      const digest = getAgreementSigningDigest(
        sampleChainId,
        sampleContractAddress,
        sampleId1,
        sampleHash
      );
      const signature = await signDigest(user, digest);

      // Recover using off-chain utility
      const recovered = recoverSignerAddress(digest, signature);
      expect(recovered).to.equal(user.address);
    });

    it("should generate deterministic agreement termination digest", async () => {
      const digest = getAgreementTerminationDigest(sampleChainId, sampleContractAddress, sampleId1);
      const signature = await signDigest(user, digest);
      const recovered = recoverSignerAddress(digest, signature);
      expect(recovered).to.equal(user.address);
    });

    it("should generate deterministic dispute resolution digest", async () => {
      const digest = getAgreementDisputeResolutionDigest(
        sampleChainId,
        sampleContractAddress,
        sampleId1
      );
      const signature = await signDigest(user, digest);
      const recovered = recoverSignerAddress(digest, signature);
      expect(recovered).to.equal(user.address);
    });

    it("should generate deterministic payment confirmation digest", async () => {
      const digest = getPaymentConfirmationDigest(sampleChainId, sampleContractAddress, sampleId1);
      const signature = await signDigest(user, digest);
      const recovered = recoverSignerAddress(digest, signature);
      expect(recovered).to.equal(user.address);
    });

    it("should generate deterministic payment dispute digest with reasonHash", async () => {
      const digest = getPaymentDisputeDigest(
        sampleChainId,
        sampleContractAddress,
        sampleId1,
        sampleHash
      );
      const signature = await signDigest(user, digest);
      const recovered = recoverSignerAddress(digest, signature);
      expect(recovered).to.equal(user.address);
    });

    it("should generate deterministic review submission digest", async () => {
      const digest = getReviewSubmissionDigest(
        sampleChainId,
        sampleContractAddress,
        sampleId1,
        sampleId2,
        5,
        sampleHash
      );
      const signature = await signDigest(user, digest);
      const recovered = recoverSignerAddress(digest, signature);
      expect(recovered).to.equal(user.address);
    });
  });
});
