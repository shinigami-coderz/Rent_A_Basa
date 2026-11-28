/**
 * Rent_A_Basa - Blockchain Client & Contract Factory
 * File: src/server/blockchain/client.ts
 *
 * Description:
 *   Initializes ethers JSON-RPC providers, loads contract ABIs and deployed addresses,
 *   enforces Hard Rule 3 testnet validation, and provides contract instances.
 *
 * Complies with:
 *   - Hard Rule 1: No value handling / payable methods
 *   - Hard Rule 2: Zero personal data on-chain
 *   - Hard Rule 3: Testnet/local execution strictly verified
 */

import { ethers } from "ethers";
import * as fs from "fs";
import * as path from "path";

export const FORBIDDEN_MAINNET_CHAIN_IDS = new Set<number>([
  1, // Ethereum Mainnet
  56, // BNB Smart Chain Mainnet
  137, // Polygon PoS Mainnet
  42161, // Arbitrum One Mainnet
  10, // Optimism Mainnet
  8453, // Base Mainnet
  43114, // Avalanche C-Chain Mainnet
  250, // Fantom Opera Mainnet
  100, // Gnosis Chain Mainnet
]);

/**
 * Validates that the connected network is strictly a test or private network.
 */
export function validateTestnet(chainId: number): void {
  if (FORBIDDEN_MAINNET_CHAIN_IDS.has(chainId)) {
    throw new Error(
      `CRITICAL SECURITY VIOLATION: Execution attempted on mainnet chainId ${chainId}. Rent_A_Basa is strictly restricted to test networks per Hard Rule 3.`
    );
  }
}

/**
 * Retrieves the JSON-RPC provider.
 */
export function getBlockchainProvider(): ethers.JsonRpcProvider {
  const rpcUrl =
    process.env.BLOCKCHAIN_RPC_URL ||
    process.env.SEPOLIA_RPC_URL ||
    "http://127.0.0.1:8545";
  return new ethers.JsonRpcProvider(rpcUrl);
}

/**
 * Safely resolves blockchain resource paths across Next.js bundler and ts-node runtimes.
 */
function resolveBlockchainPath(...segments: string[]): string {
  const candidates = [
    path.join(process.cwd(), "src", "server", "blockchain", ...segments),
    path.join(__dirname, ...segments),
    path.join(process.cwd(), "contracts", ...segments),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return candidates[0];
}

/**
 * Loads the deployment manifest (contracts.json) containing contract addresses.
 */
export function getDeploymentManifest(): {
  network: string;
  chainId: number;
  relayer: string;
  contracts: {
    AgreementRecord: string;
    PaymentRecord: string;
    TenancyReview: string;
  };
} {
  const manifestPath = resolveBlockchainPath("contracts.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Contracts manifest not found at ${manifestPath}. Run deployment first.`);
  }
  return JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
}

/**
 * Loads a contract ABI from artifacts/.
 */
export function getContractAbi(contractName: string): any[] {
  const abiPath = resolveBlockchainPath("artifacts", `${contractName}.json`);
  if (!fs.existsSync(abiPath)) {
    throw new Error(`ABI for ${contractName} not found at ${abiPath}`);
  }
  const parsed = JSON.parse(fs.readFileSync(abiPath, "utf-8"));
  if (Array.isArray(parsed)) {
    return parsed;
  }
  if (parsed && Array.isArray(parsed.abi)) {
    return parsed.abi;
  }
  throw new Error(`Invalid ABI format for ${contractName} at ${abiPath}`);
}

/**
 * Returns an instance of the AgreementRecord contract.
 */
export function getAgreementContract(runner?: ethers.ContractRunner): ethers.Contract {
  const manifest = getDeploymentManifest();
  const abi = getContractAbi("AgreementRecord");
  return new ethers.Contract(manifest.contracts.AgreementRecord, abi, runner || getBlockchainProvider());
}

/**
 * Returns an instance of the PaymentRecord contract.
 */
export function getPaymentContract(runner?: ethers.ContractRunner): ethers.Contract {
  const manifest = getDeploymentManifest();
  const abi = getContractAbi("PaymentRecord");
  return new ethers.Contract(manifest.contracts.PaymentRecord, abi, runner || getBlockchainProvider());
}

/**
 * Returns an instance of the TenancyReview contract.
 */
export function getTenancyReviewContract(runner?: ethers.ContractRunner): ethers.Contract {
  const manifest = getDeploymentManifest();
  const abi = getContractAbi("TenancyReview");
  return new ethers.Contract(manifest.contracts.TenancyReview, abi, runner || getBlockchainProvider());
}

/**
 * Returns the platform relayer wallet instance.
 * Restricts fallback to Hardhat Account #0 strictly to local loopback / test environments.
 */
export function getRelayerWallet(provider?: ethers.Provider): ethers.Wallet {
  const configuredKey = process.env.RELAYER_PRIVATE_KEY?.trim();
  if (configuredKey) {
    return new ethers.Wallet(configuredKey, provider || getBlockchainProvider());
  }

  const rpcUrl = process.env.BLOCKCHAIN_RPC_URL || process.env.SEPOLIA_RPC_URL || "http://127.0.0.1:8545";
  const isLocalRpc = rpcUrl.includes("127.0.0.1") || rpcUrl.includes("localhost");
  const isLocalOrTest =
    process.env.NODE_ENV === "test" ||
    (process.env.NODE_ENV !== "production" && isLocalRpc && !process.env.SEPOLIA_RPC_URL);

  if (!isLocalOrTest) {
    throw new Error(
      "SECURITY CONFIGURATION ERROR: RELAYER_PRIVATE_KEY must be configured for non-local networks."
    );
  }

  // Ephemeral Hardhat Account #0 fallback strictly for local Hardhat node / unit tests
  const localHardhatFallback =
    "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
  return new ethers.Wallet(localHardhatFallback, provider || getBlockchainProvider());
}
