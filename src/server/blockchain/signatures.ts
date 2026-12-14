/**
 * Rent_A_Basa - Smart Contract Cryptographic Digest & Signature Utilities (Backend)
 * File: src/server/blockchain/signatures.ts
 *
 * Standardized digest builders and signature verifiers matching the Solidity
 * smart contracts (AgreementRecord, PaymentRecord, TenancyReview).
 */

import { ethers } from "ethers";

export function getAgreementSigningDigest(
  chainId: number | bigint,
  contractAddress: string,
  agreementId: string,
  agreementHash: string
): string {
  return ethers.keccak256(
    ethers.solidityPacked(
      ["uint256", "address", "bytes32", "bytes32", "string"],
      [chainId, contractAddress, agreementId, agreementHash, "SIGN_AGREEMENT"]
    )
  );
}

export function getAgreementTerminationDigest(
  chainId: number | bigint,
  contractAddress: string,
  agreementId: string
): string {
  return ethers.keccak256(
    ethers.solidityPacked(
      ["uint256", "address", "bytes32", "string"],
      [chainId, contractAddress, agreementId, "TERMINATE_AGREEMENT"]
    )
  );
}

export function getAgreementDisputeResolutionDigest(
  chainId: number | bigint,
  contractAddress: string,
  agreementId: string
): string {
  return ethers.keccak256(
    ethers.solidityPacked(
      ["uint256", "address", "bytes32", "string"],
      [chainId, contractAddress, agreementId, "RESOLVE_DISPUTE"]
    )
  );
}

export function getPaymentConfirmationDigest(
  chainId: number | bigint,
  contractAddress: string,
  paymentId: string
): string {
  return ethers.keccak256(
    ethers.solidityPacked(
      ["uint256", "address", "bytes32", "string"],
      [chainId, contractAddress, paymentId, "CONFIRM_PAYMENT"]
    )
  );
}

export function getPaymentDisputeDigest(
  chainId: number | bigint,
  contractAddress: string,
  paymentId: string,
  reasonHash: string
): string {
  return ethers.keccak256(
    ethers.solidityPacked(
      ["uint256", "address", "bytes32", "bytes32", "string"],
      [chainId, contractAddress, paymentId, reasonHash, "DISPUTE_PAYMENT"]
    )
  );
}

export function getReviewSubmissionDigest(
  chainId: number | bigint,
  contractAddress: string,
  reviewId: string,
  agreementId: string,
  rating: number,
  reviewContentHash: string
): string {
  return ethers.keccak256(
    ethers.solidityPacked(
      ["uint256", "address", "bytes32", "bytes32", "uint8", "bytes32", "string"],
      [chainId, contractAddress, reviewId, agreementId, rating, reviewContentHash, "SUBMIT_REVIEW"]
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
