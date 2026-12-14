/**
 * Rent_A_Basa - Blockchain Meta-Transaction Relayer Service
 * File: src/server/blockchain/services.relayer.ts
 *
 * Description:
 *   Handles platform gasless transaction broadcasting on behalf of users.
 *   Interacts with AgreementRecord, PaymentRecord, and TenancyReview contracts
 *   using the platform relayer wallet.
 *
 * Complies with:
 *   - Hard Rule 1: Zero money movement (no payable functions, direct ether transfers revert)
 *   - Hard Rule 2: Zero PII on-chain (bytes32 hashes, integers, timestamps, pseudonymous addresses only)
 *   - Hard Rule 3: Testnet/local execution strictly verified via validateTestnet()
 */

import { ethers } from "ethers";
import {
  getAgreementContract,
  getPaymentContract,
  getTenancyReviewContract,
  getRelayerWallet,
  validateTestnet,
} from "./client";
import { RelayerTransactionResult } from "../types/types.blockchain";

export interface OnChainAgreementParams {
  agreementId: string;
  propertyId: string;
  landlordWallet: string;
  tenantWallet: string;
  agreementHash: string;
  rentAmountBdtPaisa: number | bigint;
  depositAmountBdtPaisa: number | bigint;
  startTimestamp: number;
  endTimestamp: number;
  noticePeriodDays: number;
  rentDueDay: number;
  templateTypeIndex?: number; // 0 = FixedTermTenancy, 1 = SubletRoom, 2 = CommercialShop
}

export interface OnChainPaymentParams {
  paymentId: string;
  agreementId: string;
  recordType: number; // 0 = Rent, 1 = Deposit, 2 = DepositRefund, 3 = Utility
  periodMonthYear: number;
  amountBdtPaisa: number | bigint;
  payerWallet: string;
  payeeWallet: string;
  receiptSlipHash: string;
}

async function getValidatedRelayer(): Promise<ethers.Wallet> {
  const relayer = getRelayerWallet();
  if (relayer.provider) {
    const network = await relayer.provider.getNetwork();
    validateTestnet(Number(network.chainId));
  }
  return relayer;
}

/**
 * Creates and registers a new agreement on-chain in Draft state via relayer.
 */
export async function createAgreementOnChain(
  params: OnChainAgreementParams
): Promise<RelayerTransactionResult> {
  const relayer = await getValidatedRelayer();

  const contract = getAgreementContract(relayer);
  const tx = await contract.createAgreement(
    params.agreementId,
    params.propertyId,
    params.landlordWallet,
    params.tenantWallet,
    params.agreementHash,
    params.rentAmountBdtPaisa,
    params.depositAmountBdtPaisa,
    params.startTimestamp,
    params.endTimestamp,
    params.noticePeriodDays,
    params.rentDueDay,
    params.templateTypeIndex ?? 0
  );

  const receipt = await tx.wait();
  return {
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    status: receipt.status === 1 ? "success" : "reverted",
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : undefined,
  };
}

/**
 * Retries contract call estimation/submission briefly when load-balanced public
 * testnet RPCs lag behind the block where a prerequisite transaction just mined.
 */
async function sendWithRpcLagRetry(
  fn: () => Promise<ethers.ContractTransactionResponse>,
  retries = 4,
  delayMs = 3000
): Promise<ethers.ContractTransactionResponse> {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err: any) {
      const isPreBroadcastRevert = err?.code === "CALL_EXCEPTION" && !err?.receipt;
      if (i === retries - 1 || !isPreBroadcastRevert) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw new Error("Transaction submission retry exhausted");
}

/**
 * Submits dual cryptographic ECDSA signatures for gasless agreement finalization.
 */
export async function submitAgreementSignaturesOnChain(
  agreementId: string,
  landlordSignature: string,
  tenantSignature: string
): Promise<RelayerTransactionResult> {
  const relayer = await getValidatedRelayer();
  const contract = getAgreementContract(relayer);

  const landlordTx = await sendWithRpcLagRetry(async () => {
    const est = await contract.signAgreement.estimateGas(agreementId, landlordSignature);
    const buffered = est + est / BigInt(2);
    return contract.signAgreement(agreementId, landlordSignature, {
      gasLimit: buffered > BigInt(120000) ? buffered : BigInt(120000),
    });
  });
  const landlordReceipt = await landlordTx.wait();
  if (!landlordReceipt || landlordReceipt.status !== 1) {
    return {
      txHash: landlordReceipt?.hash ?? landlordTx.hash,
      blockNumber: landlordReceipt?.blockNumber ?? 0,
      status: "reverted",
      gasUsed: landlordReceipt?.gasUsed ? landlordReceipt.gasUsed.toString() : undefined,
    };
  }

  const tenantTx = await sendWithRpcLagRetry(async () => {
    const est = await contract.signAgreement.estimateGas(agreementId, tenantSignature);
    const buffered = est + est / BigInt(2);
    return contract.signAgreement(agreementId, tenantSignature, {
      gasLimit: buffered > BigInt(120000) ? buffered : BigInt(120000),
    });
  });
  const receipt = await tenantTx.wait();
  if (!receipt) {
    return {
      txHash: tenantTx.hash,
      blockNumber: 0,
      status: "reverted",
    };
  }

  return {
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    status: receipt.status === 1 ? "success" : "reverted",
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : undefined,
  };
}

/**
 * Activates an agreement on-chain once its startTimestamp arrives.
 */
export async function activateAgreementOnChain(
  agreementId: string
): Promise<RelayerTransactionResult> {
  const relayer = await getValidatedRelayer();
  const contract = getAgreementContract(relayer);

  const tx = await contract.activateAgreement(agreementId);
  const receipt = await tx.wait();

  return {
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    status: receipt.status === 1 ? "success" : "reverted",
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : undefined,
  };
}

/**
 * Concludes an agreement on-chain once its endTimestamp elapses.
 */
export async function concludeAgreementOnChain(
  agreementId: string
): Promise<RelayerTransactionResult> {
  const relayer = await getValidatedRelayer();
  const contract = getAgreementContract(relayer);

  const tx = await contract.concludeAgreement(agreementId);
  const receipt = await tx.wait();

  return {
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    status: receipt.status === 1 ? "success" : "reverted",
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : undefined,
  };
}

/**
 * Mutually terminates an agreement early using dual cryptographic signatures.
 */
export async function terminateAgreementMutualOnChain(
  agreementId: string,
  landlordSignature: string,
  tenantSignature: string
): Promise<RelayerTransactionResult> {
  const relayer = await getValidatedRelayer();
  const contract = getAgreementContract(relayer);

  const tx = await contract.terminateAgreementMutual(
    agreementId,
    landlordSignature,
    tenantSignature
  );
  const receipt = await tx.wait();

  return {
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    status: receipt.status === 1 ? "success" : "reverted",
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : undefined,
  };
}

/**
 * Records an offline payment receipt on-chain.
 */
export async function recordPaymentOnChain(
  params: OnChainPaymentParams
): Promise<RelayerTransactionResult> {
  const relayer = await getValidatedRelayer();
  const contract = getPaymentContract(relayer);

  const tx = await contract.recordPayment(params);
  const receipt = await tx.wait();

  return {
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    status: receipt.status === 1 ? "success" : "reverted",
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : undefined,
  };
}

/**
 * Confirms an offline payment via counterparty gasless ECDSA signature.
 */
export async function confirmPaymentWithSignatureOnChain(
  paymentId: string,
  signature: string
): Promise<RelayerTransactionResult> {
  const relayer = await getValidatedRelayer();
  const contract = getPaymentContract(relayer);

  const tx = await contract.confirmPaymentWithSignature(paymentId, signature);
  const receipt = await tx.wait();

  return {
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    status: receipt.status === 1 ? "success" : "reverted",
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : undefined,
  };
}

/**
 * Disputes an offline payment via counterparty gasless ECDSA signature and unlocks rent period.
 */
export async function disputePaymentWithSignatureOnChain(
  paymentId: string,
  reasonHash: string,
  signature: string
): Promise<RelayerTransactionResult> {
  const relayer = await getValidatedRelayer();
  const contract = getPaymentContract(relayer);

  const tx = await contract.disputePaymentWithSignature(paymentId, reasonHash, signature);
  const receipt = await tx.wait();

  return {
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    status: receipt.status === 1 ? "success" : "reverted",
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : undefined,
  };
}

/**
 * Submits a tenancy review via reviewer's gasless ECDSA signature.
 */
export async function submitTenancyReviewWithSignatureOnChain(
  reviewId: string,
  agreementId: string,
  rating: number,
  reviewContentHash: string,
  signature: string
): Promise<RelayerTransactionResult> {
  const relayer = await getValidatedRelayer();
  const contract = getTenancyReviewContract(relayer);

  const tx = await contract.submitReviewWithSignature(
    reviewId,
    agreementId,
    rating,
    reviewContentHash,
    signature
  );
  const receipt = await tx.wait();

  return {
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    status: receipt.status === 1 ? "success" : "reverted",
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : undefined,
  };
}

/**
 * Administratively revokes a review on-chain for verified defamation or extortion.
 */
export async function revokeReviewOnChain(
  reviewId: string,
  reasonHash: string
): Promise<RelayerTransactionResult> {
  const relayer = await getValidatedRelayer();
  const contract = getTenancyReviewContract(relayer);

  const tx = await contract.revokeReview(reviewId, reasonHash);
  const receipt = await tx.wait();

  return {
    txHash: receipt.hash,
    blockNumber: receipt.blockNumber,
    status: receipt.status === 1 ? "success" : "reverted",
    gasUsed: receipt.gasUsed ? receipt.gasUsed.toString() : undefined,
  };
}
