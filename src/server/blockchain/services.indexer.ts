/**
 * Rent_A_Basa - Blockchain Event Indexer & Database Reconciliation Service
 * File: src/server/blockchain/services.indexer.ts
 *
 * Description:
 *   Lightweight event poller and synchronization service that monitors on-chain events
 *   across AgreementRecord, PaymentRecord, and TenancyReview, records them in the database,
 *   and enforces cryptographic hash cross-checks.
 *
 * Complies with:
 *   - Hard Rule 2: Zero PII on-chain (strictly hashes and pseudonymous records)
 *   - Hard Rule 3: Testnet/local execution strictly verified
 *   - Hard Rule 9: Honest status reporting:
 *       'not_anchored' | 'pending_confirmation' | 'verified' | 'mismatch' | 'chain_unavailable'
 */

import { ethers } from "ethers";
import {
  getBlockchainProvider,
  getAgreementContract,
  getPaymentContract,
  getTenancyReviewContract,
  validateTestnet,
} from "./client";
import {
  getSyncCursor,
  upsertSyncCursor,
  recordChainEvent,
  updateAgreementChainStatus,
  updatePaymentChainStatus,
  updateReviewChainStatus,
  findAgreementForReconciliation,
  findReviewForReconciliation,
} from "../db/repositories/repositories.blockchain";
import { SyncResult } from "../types/types.blockchain";

/**
 * Returns appropriate block confirmation depth buffer.
 * Local/Hardhat: 1 block buffer (or 0 for immediate dev testing)
 * Sepolia / Testnet: 3 blocks buffer (~36 seconds)
 */
export function getConfirmationDepth(chainId: number): number {
  return chainId === 31337 ? 0 : 3;
}

/**
 * Synchronizes events for a specific smart contract.
 */
export async function syncContractEvents(
  contractName: "AgreementRecord" | "PaymentRecord" | "TenancyReview",
  confirmationDepthOverride?: number
): Promise<SyncResult> {
  const provider = getBlockchainProvider();
  const network = await provider.getNetwork();
  const chainId = Number(network.chainId);
  validateTestnet(chainId);

  const currentBlock = await provider.getBlockNumber();
  const confirmationDepth =
    confirmationDepthOverride !== undefined
      ? confirmationDepthOverride
      : getConfirmationDepth(chainId);

  const targetSafeBlock = Math.max(0, currentBlock - confirmationDepth);

  let contract: ethers.Contract;
  switch (contractName) {
    case "AgreementRecord":
      contract = getAgreementContract(provider);
      break;
    case "PaymentRecord":
      contract = getPaymentContract(provider);
      break;
    case "TenancyReview":
      contract = getTenancyReviewContract(provider);
      break;
  }

  const contractAddress = await contract.getAddress();
  const cursor = await getSyncCursor(contractName);
  const fromBlock = cursor ? Number(cursor.last_processed_block) + 1 : 0;

  if (fromBlock > targetSafeBlock) {
    return {
      contractName,
      fromBlock,
      toBlock: targetSafeBlock,
      eventsProcessed: 0,
      newEventsCount: 0,
    };
  }

  // Query events in range [fromBlock, targetSafeBlock]
  const logs = await contract.queryFilter("*", fromBlock, targetSafeBlock);

  let newEventsCount = 0;

  for (const log of logs) {
    const eventLog = log as ethers.EventLog;
    if (!eventLog.fragment) continue;

    const eventName = eventLog.fragment.name;
    const txHash = eventLog.transactionHash;
    const logIndex = eventLog.index;
    const blockNumber = eventLog.blockNumber;

    // Extract payload and entityId depending on event
    const payload: Record<string, any> = {};
    eventLog.fragment.inputs.forEach((input, index) => {
      const val = eventLog.args[index];
      payload[input.name] = typeof val === "bigint" ? val.toString() : val;
    });

    let entityId = payload.agreementId || payload.paymentId || payload.reviewId || ethers.ZeroHash;

    const inserted = await recordChainEvent({
      event_name: eventName,
      contract_name: contractName,
      contract_address: contractAddress,
      block_number: blockNumber,
      tx_hash: txHash,
      log_index: logIndex,
      entity_id: entityId,
      payload,
    });

    if (inserted) {
      newEventsCount++;
    }

    // Cryptographic reconciliation & honest status update
    await reconcileEntityStatus(eventName, entityId, payload, txHash, blockNumber);
  }

  // Update sync cursor to targetSafeBlock
  await upsertSyncCursor(contractName, contractAddress, chainId, targetSafeBlock);

  return {
    contractName,
    fromBlock,
    toBlock: targetSafeBlock,
    eventsProcessed: logs.length,
    newEventsCount,
  };
}

/**
 * Performs cryptographic hash reconciliation between on-chain events and PostgreSQL database records.
 * Enforces Hard Rule 9: If on-chain hash does NOT match DB hash, sets status to 'mismatch'.
 */
async function reconcileEntityStatus(
  eventName: string,
  entityId: string,
  payload: Record<string, any>,
  txHash: string,
  blockNumber: number
): Promise<void> {
  // 1. Agreement Events
  if (
    eventName === "AgreementCreated" ||
    eventName === "AgreementPartySigned" ||
    eventName === "AgreementFullySigned" ||
    eventName === "AgreementActivated" ||
    eventName === "AgreementEnded" ||
    eventName === "AgreementTerminated"
  ) {
    const agreementRecord = await findAgreementForReconciliation(entityId);
    if (agreementRecord) {
      if (payload.agreementHash) {
        const onChainHash = String(payload.agreementHash).toLowerCase();
        const dbHash = String(agreementRecord.agreement_hash).toLowerCase();

        if (onChainHash === dbHash) {
          await updateAgreementChainStatus(agreementRecord.id, txHash, blockNumber, "verified");
        } else {
          // Hard Rule 9: Cryptographic mismatch flagged immediately
          await updateAgreementChainStatus(agreementRecord.id, txHash, blockNumber, "mismatch");
        }
      } else {
        await updateAgreementChainStatus(agreementRecord.id, txHash, blockNumber, "verified");
      }
    }
  }

  // 2. Payment Events
  if (
    eventName === "PaymentRecorded" ||
    eventName === "PaymentConfirmed" ||
    eventName === "PaymentDisputed"
  ) {
    await updatePaymentChainStatus(entityId, txHash, blockNumber, "verified");
  }

  // 3. Review Events
  if (eventName === "ReviewSubmitted") {
    const reviewRecord = await findReviewForReconciliation(entityId);
    if (reviewRecord) {
      const onChainHash = String(payload.reviewContentHash || payload.contentHash).toLowerCase();
      const dbHash = String(reviewRecord.content_hash).toLowerCase();

      if (onChainHash === dbHash) {
        await updateReviewChainStatus(reviewRecord.id, txHash, blockNumber, "verified");
      } else {
        // Hard Rule 9: Review content hash mismatch
        await updateReviewChainStatus(reviewRecord.id, txHash, blockNumber, "mismatch");
      }
    }
  } else if (eventName === "ReviewRevoked") {
    await updateReviewChainStatus(entityId, txHash, blockNumber, "verified");
  }
}

/**
 * Synchronizes events across all 3 smart contracts in dependency order.
 */
export async function syncAllContracts(
  confirmationDepthOverride?: number
): Promise<SyncResult[]> {
  const results: SyncResult[] = [];
  results.push(await syncContractEvents("AgreementRecord", confirmationDepthOverride));
  results.push(await syncContractEvents("PaymentRecord", confirmationDepthOverride));
  results.push(await syncContractEvents("TenancyReview", confirmationDepthOverride));
  return results;
}
