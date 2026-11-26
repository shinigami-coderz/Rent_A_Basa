/**
 * Rent_A_Basa - Mainnet Rejection Guard Unit Tests
 * File: contracts/test/ChainGuard.test.ts
 *
 * Verifies Hard Rule 3:
 *   "Test or private networks only. Never add mainnet config or real funds.
 *    The app/contracts must refuse to start on a mainnet chain id."
 */

import { expect } from "chai";
import {
  validateTestnetOnly,
  isMainnetChainId,
  FORBIDDEN_MAINNET_CHAIN_IDS,
} from "../scripts/guard-network";

describe("Blockchain Security Guard - Mainnet Denial (Hard Rule 3)", () => {
  it("should detect all primary production mainnets as forbidden", () => {
    expect(isMainnetChainId(1)).to.be.true; // Ethereum Mainnet
    expect(isMainnetChainId(56)).to.be.true; // BSC Mainnet
    expect(isMainnetChainId(137)).to.be.true; // Polygon PoS Mainnet
    expect(isMainnetChainId(42161)).to.be.true; // Arbitrum One
    expect(isMainnetChainId(10)).to.be.true; // Optimism
    expect(isMainnetChainId(8453)).to.be.true; // Base
  });

  it("should throw critical security error when attempting execution on Ethereum mainnet (chainId: 1)", () => {
    expect(() => validateTestnetOnly(1)).to.throw(
      /CRITICAL SECURITY VIOLATION: Execution attempted on mainnet chainId 1/
    );
  });

  it("should throw critical security error for all configured mainnet chain IDs", () => {
    for (const chainId of FORBIDDEN_MAINNET_CHAIN_IDS) {
      expect(() => validateTestnetOnly(chainId)).to.throw(/CRITICAL SECURITY VIOLATION/);
    }
  });

  it("should permit execution on valid testnets and local dev networks", () => {
    expect(() => validateTestnetOnly(31337)).to.not.throw(); // Local Hardhat Node
    expect(() => validateTestnetOnly(11155111)).to.not.throw(); // Ethereum Sepolia Testnet
    expect(() => validateTestnetOnly(80002)).to.not.throw(); // Polygon Amoy Testnet
    expect(() => validateTestnetOnly(1337)).to.not.throw(); // Private local Ganache / Geth
  });
});
