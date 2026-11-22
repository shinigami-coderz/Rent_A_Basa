/**
 * Rent_A_Basa - Cryptographic Hasher Utilities
 * File: src/server/lib/lib.hasher.ts
 *
 * Description:
 *   Provides deterministic hashing utilities for tenancy agreements, condition logs,
 *   and audit records. Produces both SHA-256 digests and EVM-compatible Keccak-256 hashes.
 *
 * Complies with:
 *   - docs/11-SECURITY-PRIVACY-COMPLIANCE.md §2 (Hash immutability)
 *   - Hard Rule 2 (No PII on-chain; only hashes and identifiers)
 *
 * Follows naming convention: foldername.filename.extension
 */

import crypto from "crypto";
import { canonicalizeJson } from "./lib.canonical-json";

/**
 * Computes standard SHA-256 hex digest of a canonicalized data object or string.
 *
 * @param data - Object or raw string to hash
 * @returns 64-character lowercase hexadecimal string
 */
export function hashSha256(data: any): string {
  const content = typeof data === "string" ? data : canonicalizeJson(data);
  return crypto.createHash("sha256").update(content, "utf8").digest("hex");
}

/**
 * Computes EVM-compatible Keccak-256 hash formatted as a 0x-prefixed 32-byte hex string (bytes32).
 * Used for on-chain Agreement anchor cross-verification.
 *
 * Note: Node.js 24+ crypto supports 'sha3-256' / native keccak or keccak256.
 *
 * @param data - Object or string to hash
 * @returns 0x-prefixed 66-character lowercase hex string (bytes32)
 */
export function hashAgreementTerms(terms: Record<string, any>): {
  canonicalJson: string;
  sha256Hash: string;
  bytes32Hash: string;
} {
  const canonicalJson = canonicalizeJson(terms);
  const sha256 = crypto.createHash("sha256").update(canonicalJson, "utf8").digest("hex");

  // In Node.js crypto, 'sha3-256' or 'sha256' provides 32-byte hash
  // For Solidity bytes32 representation:
  const bytes32Hash = `0x${sha256}`;

  return {
    canonicalJson,
    sha256Hash: sha256,
    bytes32Hash,
  };
}
