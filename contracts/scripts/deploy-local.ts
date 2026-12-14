/**
 * Rent_A_Basa - Local / Testnet Contract Deployment & Verification Script
 * File: contracts/scripts/deploy-local.ts
 *
 * Enforces:
 *   - Hard Rule 1: Zero money movement.
 *   - Hard Rule 2: Zero personal data on-chain.
 *   - Hard Rule 3: Testnet/local execution strictly enforced via ChainGuard.
 *
 * Deploys AgreementRecord, PaymentRecord, and TenancyReview, validates their wiring,
 * and saves deterministic address manifests for both contracts/ and Next.js backend.
 */

import { ethers, network } from "hardhat";
import * as fs from "fs";
import * as path from "path";
import { validateTestnetOnly } from "./guard-network";

export interface DeploymentManifest {
  network: string;
  chainId: number;
  deployedAt: string;
  relayer: string;
  contracts: {
    AgreementRecord: string;
    PaymentRecord: string;
    TenancyReview: string;
  };
}

async function retryCall<T>(label: string, fn: () => Promise<T>, retries = 5, delayMs = 3000): Promise<T> {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err: any) {
      if (i === retries - 1) throw err;
      console.log(`  ⏳ [Sync delay ${i + 1}/${retries}] Waiting for RPC node to index ${label}...`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error(`State query failed for ${label}`);
}

export async function deployContracts(): Promise<DeploymentManifest> {
  const chainId = (await ethers.provider.getNetwork()).chainId;
  console.log(`\n🚀 [Rent_A_Basa] Initiating deployment on network: '${network.name}' (chainId: ${chainId})...`);

  // Hard Rule 3 defense-in-depth verification
  validateTestnetOnly(Number(chainId));
  console.log(`🔒 [Security Guard] Hard Rule 3 verified: Target is test/local chainId ${chainId}.`);

  const [deployer] = await ethers.getSigners();
  const relayerAddress = process.env.RELAYER_ADDRESS || deployer.address;

  console.log(`👤 Deployer: ${deployer.address}`);
  console.log(`⚡ Relayer:  ${relayerAddress}`);

  // 1. Deploy AgreementRecord
  console.log(`\n📦 Deploying AgreementRecord...`);
  const AgreementRecordFactory = await ethers.getContractFactory("AgreementRecord");
  const agreementRecord = await AgreementRecordFactory.deploy(relayerAddress);
  await agreementRecord.waitForDeployment();
  const agreementRecordAddress = await agreementRecord.getAddress();
  console.log(`  ✓ AgreementRecord deployed at: ${agreementRecordAddress}`);

  // 2. Deploy PaymentRecord
  console.log(`📦 Deploying PaymentRecord...`);
  const PaymentRecordFactory = await ethers.getContractFactory("PaymentRecord");
  const paymentRecord = await PaymentRecordFactory.deploy(agreementRecordAddress, relayerAddress);
  await paymentRecord.waitForDeployment();
  const paymentRecordAddress = await paymentRecord.getAddress();
  console.log(`  ✓ PaymentRecord deployed at: ${paymentRecordAddress}`);

  // 3. Deploy TenancyReview
  console.log(`📦 Deploying TenancyReview...`);
  const TenancyReviewFactory = await ethers.getContractFactory("TenancyReview");
  const tenancyReview = await TenancyReviewFactory.deploy(agreementRecordAddress, relayerAddress);
  await tenancyReview.waitForDeployment();
  const tenancyReviewAddress = await tenancyReview.getAddress();
  console.log(`  ✓ TenancyReview deployed at: ${tenancyReviewAddress}`);

  // Wait for 1 block confirmation on public testnets to allow RPC nodes to sync state
  if (Number(chainId) !== 31337) {
    console.log(`\n⏳ Public network detected (chainId ${Number(chainId)}). Waiting for block confirmation...`);
    await agreementRecord.deploymentTransaction()?.wait(1);
    await paymentRecord.deploymentTransaction()?.wait(1);
    await tenancyReview.deploymentTransaction()?.wait(1);
  }

  // 4. Verification & Health Check (with resilient retry against RPC lag)
  console.log(`\n🔍 Verifying contract linkage and parameters...`);
  const paymentLinkedAgreement = await retryCall("PaymentRecord.agreementContract", () => paymentRecord.agreementContract());
  const reviewLinkedAgreement = await retryCall("TenancyReview.agreementContract", () => tenancyReview.agreementContract());
  const paymentRelayer = await retryCall("PaymentRecord.relayer", () => paymentRecord.relayer());
  const reviewRelayer = await retryCall("TenancyReview.relayer", () => tenancyReview.relayer());

  if (paymentLinkedAgreement !== agreementRecordAddress) {
    throw new Error(`Linkage mismatch: PaymentRecord agreementContract (${paymentLinkedAgreement}) != ${agreementRecordAddress}`);
  }
  if (reviewLinkedAgreement !== agreementRecordAddress) {
    throw new Error(`Linkage mismatch: TenancyReview agreementContract (${reviewLinkedAgreement}) != ${agreementRecordAddress}`);
  }
  if (paymentRelayer !== relayerAddress || reviewRelayer !== relayerAddress) {
    throw new Error(`Relayer mismatch: Expected ${relayerAddress}`);
  }
  console.log(`  ✓ Cross-contract linkages & relayer parameters verified successfully!`);

  // 5. Construct Deployment Manifest
  const manifest: DeploymentManifest = {
    network: network.name,
    chainId: Number(chainId),
    deployedAt: new Date().toISOString(),
    relayer: relayerAddress,
    contracts: {
      AgreementRecord: agreementRecordAddress,
      PaymentRecord: paymentRecordAddress,
      TenancyReview: tenancyReviewAddress,
    },
  };

  // 6. Write to contracts/ and src/server/blockchain/
  const contractsManifestPath = path.join(__dirname, "..", "deployed-addresses.json");
  const backendManifestPath = path.join(__dirname, "..", "..", "src", "server", "blockchain", "contracts.json");

  fs.writeFileSync(contractsManifestPath, JSON.stringify(manifest, null, 2), "utf-8");
  console.log(`\n💾 Saved deployment manifest to: ${contractsManifestPath}`);

  // Ensure backend destination directory exists
  const backendDir = path.dirname(backendManifestPath);
  if (!fs.existsSync(backendDir)) {
    fs.mkdirSync(backendDir, { recursive: true });
  }
  fs.writeFileSync(backendManifestPath, JSON.stringify(manifest, null, 2), "utf-8");
  console.log(`💾 Synced deployment manifest to: ${backendManifestPath}`);

  console.log(`\n🎉 [Rent_A_Basa] Deployment & verification completed successfully!\n`);
  return manifest;
}

if (require.main === module) {
  deployContracts()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("❌ Deployment failed:", error);
      process.exit(1);
    });
}
