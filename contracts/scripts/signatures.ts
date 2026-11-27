/**
 * Rent_A_Basa - Smart Contract Cryptographic Digest & Signature Utilities
 * File: contracts/scripts/signatures.ts
 *
 * Provides deterministic digest builders and signing helpers that match
 * OpenZeppelin's MessageHashUtils.toEthSignedMessageHash() on-chain.
 */

import { ethers } from "ethers";

/**
 * Computes raw keccak256 digest for gasless agreement signing.
 * Domain-bound to both agreementId and canonical agreementHash.
 */
export function getAgreementSigningDigest(agreementId: string, agreementHash?: string): string {
  if (agreementHash) {
    return ethers.keccak256(
      ethers.solidityPacked(
        ["bytes32", "bytes32", "string"],
        [agreementId, agreementHash, "SIGN_AGREEMENT"]
      )
    );
  }
  return ethers.keccak256(
    ethers.solidityPacked(["bytes32", "string"], [agreementId, "SIGN_AGREEMENT"])
  );
}

/**
 * Computes raw keccak256 digest for mutual agreement termination.
 * On-chain matches: keccak256(abi.encodePacked(agreementId, "TERMINATE_AGREEMENT"))
 */
export function getAgreementTerminationDigest(agreementId: string): string {
  return ethers.keccak256(
    ethers.solidityPacked(["bytes32", "string"], [agreementId, "TERMINATE_AGREEMENT"])
  );
}

/**
 * Computes raw keccak256 digest for mutual agreement dispute resolution.
 * On-chain matches: keccak256(abi.encodePacked(agreementId, "RESOLVE_DISPUTE"))
 */
export function getAgreementDisputeResolutionDigest(agreementId: string): string {
  return ethers.keccak256(
    ethers.solidityPacked(["bytes32", "string"], [agreementId, "RESOLVE_DISPUTE"])
  );
}

/**
 * Computes raw keccak256 digest for counterparty payment confirmation.
 * On-chain matches: keccak256(abi.encodePacked(paymentId, "CONFIRM_PAYMENT"))
 */
export function getPaymentConfirmationDigest(paymentId: string): string {
  return ethers.keccak256(
    ethers.solidityPacked(["bytes32", "string"], [paymentId, "CONFIRM_PAYMENT"])
  );
}

/**
 * Computes raw keccak256 digest for counterparty payment dispute.
 * On-chain matches: keccak256(abi.encodePacked(paymentId, reasonHash, "DISPUTE_PAYMENT"))
 */
export function getPaymentDisputeDigest(paymentId: string, reasonHash: string): string {
  return ethers.keccak256(
    ethers.solidityPacked(
      ["bytes32", "bytes32", "string"],
      [paymentId, reasonHash, "DISPUTE_PAYMENT"]
    )
  );
}

/**
 * Computes raw keccak256 digest for gasless tenancy review submission.
 * On-chain matches: keccak256(abi.encodePacked(reviewId, agreementId, rating, reviewContentHash, "SUBMIT_REVIEW"))
 */
export function getReviewSubmissionDigest(
  reviewId: string,
  agreementId: string,
  rating: number,
  reviewContentHash: string
): string {
  return ethers.keccak256(
    ethers.solidityPacked(
      ["bytes32", "bytes32", "uint8", "bytes32", "string"],
      [reviewId, agreementId, rating, reviewContentHash, "SUBMIT_REVIEW"]
    )
  );
}

/**
 * Produces an Ethereum Signed Message signature (EIP-191 personal_sign format)
 * using an ethers Signer over a 32-byte digest.
 */
export async function signDigest(
  signer: ethers.Signer,
  digest: string
): Promise<string> {
  return signer.signMessage(ethers.getBytes(digest));
}

/**
 * Recovers the Ethereum address that signed the digest with EIP-191 personal_sign format.
 */
export function recoverSignerAddress(digest: string, signature: string): string {
  return ethers.verifyMessage(ethers.getBytes(digest), signature);
}
