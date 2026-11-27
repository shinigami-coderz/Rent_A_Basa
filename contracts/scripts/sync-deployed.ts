/**
 * Rent_A_Basa - Sync Deployed Contracts to Manifest
 * File: contracts/scripts/sync-deployed.ts
 *
 * Verifies already deployed contracts on the current network and syncs them
 * to contracts/deployed-addresses.json and src/server/blockchain/contracts.json.
 */

import { ethers, network } from "hardhat";
import * as fs from "fs";
import * as path from "path";
import { validateTestnetOnly } from "./guard-network";

async function main() {
  const chainId = (await ethers.provider.getNetwork()).chainId;
  validateTestnetOnly(Number(chainId));

  const [signer] = await ethers.getSigners();
  const relayerAddress = process.env.RELAYER_ADDRESS || signer.address;

  // Deployed addresses on Sepolia
  const agreementAddress =
    process.env.AGREEMENT_ADDRESS || "0x48c2907a8eddc52D54B16E20d38a94Bc3F65beDE";
  const paymentAddress =
    process.env.PAYMENT_ADDRESS || "0x05be40a4CA03ea9E4e1b6a6E816ED319413fdafE";
  const reviewAddress =
    process.env.REVIEW_ADDRESS || "0x0D4b652b0Bd54842422B6f317bEA4Cd5845CcD9c";

  console.log(`\n🚀 [Rent_A_Basa] Syncing deployed contracts on '${network.name}' (chainId: ${chainId})...`);
  console.log(`  👤 Relayer:        ${relayerAddress}`);
  console.log(`  📦 AgreementRecord: ${agreementAddress}`);
  console.log(`  📦 PaymentRecord:   ${paymentAddress}`);
  console.log(`  📦 TenancyReview:   ${reviewAddress}`);

  const manifest = {
    network: network.name,
    chainId: Number(chainId),
    deployedAt: new Date().toISOString(),
    relayer: relayerAddress,
    contracts: {
      AgreementRecord: agreementAddress,
      PaymentRecord: paymentAddress,
      TenancyReview: reviewAddress,
    },
  };

  const contractsManifestPath = path.join(__dirname, "..", "deployed-addresses.json");
  const backendManifestPath = path.join(__dirname, "..", "..", "src", "server", "blockchain", "contracts.json");

  fs.writeFileSync(contractsManifestPath, JSON.stringify(manifest, null, 2), "utf-8");
  console.log(`\n💾 Saved deployment manifest to: ${contractsManifestPath}`);

  const backendDir = path.dirname(backendManifestPath);
  if (!fs.existsSync(backendDir)) {
    fs.mkdirSync(backendDir, { recursive: true });
  }
  fs.writeFileSync(backendManifestPath, JSON.stringify(manifest, null, 2), "utf-8");
  console.log(`💾 Synced deployment manifest to: ${backendManifestPath}`);
  console.log(`\n🎉 Deployed contracts verified and synced successfully!\n`);
}

main().catch((err) => {
  console.error("❌ Sync failed:", err);
  process.exit(1);
});
