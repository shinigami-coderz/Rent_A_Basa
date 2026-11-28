/**
 * Rent_A_Basa - Blockchain Database Repository
 * File: src/server/db/repositories/repositories.blockchain.ts
 *
 * Description:
 *   Data access layer for blockchain event indexing and synchronization:
 *     - Cursor persistence for block ingestion across smart contracts
 *     - Idempotent recording of on-chain event logs
 *     - Status updates for agreements, payments, and reviews
 *     - Entity hash lookup for cryptographic reconciliation
 *
 * Complies with:
 *   - Hard Rule 3: Testnet/local execution only
 *   - Hard Rule 9: Honest status reporting
 */

import { ethers } from "ethers";
import { query } from "../db.client";
import {
  ChainSyncCursor,
  DbChainEvent,
  InsertChainEvent,
  ChainVerificationStatus,
} from "../../types/types.blockchain";

/**
 * Retrieves the current block processing cursor for a named contract.
 */
export async function getSyncCursor(contractName: string): Promise<ChainSyncCursor | null> {
  const sql = `
    SELECT contract_name, contract_address, chain_id, last_processed_block, updated_at
    FROM chain_sync_cursor
    WHERE contract_name = $1
    LIMIT 1;
  `;
  const result = await query<ChainSyncCursor>(sql, [contractName]);
  return result.rows[0] || null;
}

/**
 * Inserts or updates the block processing cursor for a named contract.
 */
export async function upsertSyncCursor(
  contractName: string,
  contractAddress: string,
  chainId: number,
  lastProcessedBlock: number
): Promise<void> {
  const sql = `
    INSERT INTO chain_sync_cursor (
      contract_name, contract_address, chain_id, last_processed_block, updated_at
    ) VALUES ($1, $2, $3, $4, NOW())
    ON CONFLICT (contract_name)
    DO UPDATE SET
      contract_address = EXCLUDED.contract_address,
      chain_id = EXCLUDED.chain_id,
      last_processed_block = EXCLUDED.last_processed_block,
      updated_at = NOW();
  `;
  await query(sql, [contractName, contractAddress, chainId, lastProcessedBlock]);
}

/**
 * Idempotently records an on-chain event log.
 * Returns true if inserted, false if skipped due to duplicate (tx_hash, log_index).
 */
export async function recordChainEvent(event: InsertChainEvent): Promise<boolean> {
  const sql = `
    INSERT INTO chain_events (
      event_name, contract_name, contract_address, block_number,
      tx_hash, log_index, entity_id, payload, created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
    ON CONFLICT (tx_hash, log_index) DO NOTHING
    RETURNING id;
  `;
  const result = await query(sql, [
    event.event_name,
    event.contract_name,
    event.contract_address,
    event.block_number,
    event.tx_hash,
    event.log_index,
    event.entity_id,
    JSON.stringify(event.payload),
  ]);
  return result.rowCount ? result.rowCount > 0 : false;
}

/**
 * Retrieves all captured chain events for a specific entity ID.
 */
export async function getChainEventsForEntity(entityId: string): Promise<DbChainEvent[]> {
  const sql = `
    SELECT id, event_name, contract_name, contract_address, block_number,
           tx_hash, log_index, entity_id, payload, created_at
    FROM chain_events
    WHERE entity_id = $1
    ORDER BY block_number ASC, log_index ASC;
  `;
  const result = await query<DbChainEvent>(sql, [entityId]);
  return result.rows;
}

/**
 * Updates an agreement's on-chain anchor details and verification status.
 */
export async function updateAgreementChainStatus(
  agreementId: string,
  txHash: string,
  blockNumber: number,
  status: ChainVerificationStatus
): Promise<void> {
  const sql = `
    UPDATE agreements
    SET chain_tx_hash = $1,
        chain_block_number = $2,
        chain_status = $3,
        updated_at = NOW()
    WHERE id::text = $4 OR agreement_hash = $4;
  `;
  await query(sql, [txHash, blockNumber, status, agreementId]);
}

/**
 * Updates a payment record's on-chain anchor details and verification status.
 */
export async function updatePaymentChainStatus(
  paymentId: string,
  txHash: string,
  blockNumber: number,
  status: ChainVerificationStatus
): Promise<void> {
  const sql = `
    UPDATE payments
    SET chain_tx_hash = $1,
        chain_block_number = $2,
        chain_status = $3,
        updated_at = NOW()
    WHERE id::text = $4 OR transaction_reference = $4;
  `;
  await query(sql, [txHash, blockNumber, status, paymentId]);
}

/**
 * Updates a review's on-chain anchor details and verification status.
 */
export async function updateReviewChainStatus(
  reviewId: string,
  txHash: string,
  blockNumber: number,
  status: ChainVerificationStatus
): Promise<void> {
  const sql = `
    UPDATE reviews
    SET chain_tx_hash = $1,
        chain_block_number = $2,
        chain_status = $3,
        updated_at = NOW()
    WHERE id::text = $4 OR content_hash = $4;
  `;
  await query(sql, [txHash, blockNumber, status, reviewId]);
}

/**
 * Finds an agreement by ID or agreement_hash for cryptographic reconciliation.
 */
export async function findAgreementForReconciliation(
  identifier: string
): Promise<{ id: string; agreement_hash: string; chain_status: string } | null> {
  const sql = `
    SELECT id, agreement_hash, chain_status
    FROM agreements
    WHERE id::text = $1 OR agreement_hash = $1
    LIMIT 1;
  `;
  const result = await query<{ id: string; agreement_hash: string; chain_status: string }>(sql, [identifier]);
  if (result.rows[0]) {
    return result.rows[0];
  }

  // On-chain AgreementRecord.agreementId is keccak256(toUtf8Bytes(agreements.id))
  if (/^0x[0-9a-fA-F]{64}$/.test(identifier)) {
    const target = identifier.toLowerCase();
    const candidates = await query<{ id: string; agreement_hash: string; chain_status: string }>(
      `SELECT id, agreement_hash, chain_status FROM agreements ORDER BY created_at DESC LIMIT 1000;`
    );
    for (const row of candidates.rows) {
      if (ethers.keccak256(ethers.toUtf8Bytes(row.id)).toLowerCase() === target) {
        return row;
      }
    }
  }

  return null;
}

/**
 * Finds a review by ID or content_hash for cryptographic reconciliation.
 */
export async function findReviewForReconciliation(
  identifier: string
): Promise<{ id: string; content_hash: string; chain_status: string } | null> {
  const sql = `
    SELECT id, content_hash, chain_status
    FROM reviews
    WHERE id::text = $1 OR content_hash = $1
    LIMIT 1;
  `;
  const result = await query<{ id: string; content_hash: string; chain_status: string }>(sql, [identifier]);
  return result.rows[0] || null;
}
