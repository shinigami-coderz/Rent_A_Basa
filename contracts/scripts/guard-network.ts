/**
 * Rent_A_Basa - Network Security & Mainnet Denial Guard
 * File: contracts/scripts/guard-network.ts
 *
 * Description:
 *   Hard Rule 3 strictly dictates: "Test or private networks only. Never add mainnet
 *   config or real funds. The app/contracts must refuse to start on a mainnet chain id."
 *
 *   This utility verifies that execution target is NEVER a mainnet chain.
 */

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
 * Checks whether a chainId corresponds to any known public production mainnet.
 */
export function isMainnetChainId(chainId: number): boolean {
  return FORBIDDEN_MAINNET_CHAIN_IDS.has(chainId);
}

/**
 * Enforces that a given chain ID is strictly a test or private network.
 * Throws a critical security error if a mainnet chain ID is detected.
 *
 * @param chainId - Numerical chain ID to evaluate
 */
export function validateTestnetOnly(chainId: number): void {
  if (isMainnetChainId(chainId)) {
    throw new Error(
      `CRITICAL SECURITY VIOLATION: Execution attempted on mainnet chainId ${chainId}. Rent_A_Basa is restricted to test networks only per Hard Rule 3.`
    );
  }
}
