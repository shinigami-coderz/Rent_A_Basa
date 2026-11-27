/**
 * Rent_A_Basa - Smart Contract Cryptographic Digest & Signature Utilities (Backend)
 * File: src/server/blockchain/signatures.ts
 *
 * Standardized digest builders and signature verifiers matching the Solidity
 * smart contracts (AgreementRecord, PaymentRecord, TenancyReview).
 */

import { ethers } from "ethers";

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

export function getAgreementTerminationDigest(agreementId: string): string {
  return ethers.keccak256(
    ethers.solidityPacked(["bytes32", "string"], [agreementId, "TERMINATE_AGREEMENT"])
  );
}

export function getAgreementDisputeResolutionDigest(agreementId: string): string {
  return ethers.keccak256(
    ethers.solidityPacked(["bytes32", "string"], [agreementId, "RESOLVE_DISPUTE"])
  );
}

export function getPaymentConfirmationDigest(paymentId: string): string {
  return ethers.keccak256(
    ethers.solidityPacked(["bytes32", "string"], [paymentId, "CONFIRM_PAYMENT"])
  );
}

export function getPaymentDisputeDigest(paymentId: string, reasonHash: string): string {
  return ethers.keccak256(
    ethers.solidityPacked(
      ["bytes32", "bytes32", "string"],
      [paymentId, reasonHash, "DISPUTE_PAYMENT"]
    )
  );
}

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

export async function signDigest(
  signer: ethers.Signer,
  digest: string
): Promise<string> {
  return signer.signMessage(ethers.getBytes(digest));
}

export function recoverSignerAddress(digest: string, signature: string): string {
  return ethers.verifyMessage(ethers.getBytes(digest), signature);
}
