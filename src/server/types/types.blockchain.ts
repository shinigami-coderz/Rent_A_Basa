/**
 * Rent_A_Basa - Blockchain Domain Types & Status Contracts
 * File: src/server/types/types.blockchain.ts
 *
 * Enforces:
 *   - Hard Rule 9 (Honest status reporting):
 *       'not_anchored' | 'pending_confirmation' | 'verified' | 'mismatch' | 'chain_unavailable'
 *   - Zero personal data on-chain (hashes, addresses, timestamps only).
 */

export type ChainVerificationStatus =
  | "not_anchored"          // Still off-chain, no transaction broadcasted yet
  | "pending_confirmation" // Broadcasted / mined, awaiting required confirmation depth
  | "verified"             // Confirmed on-chain and cryptographic hash matches database
  | "mismatch"             // On-chain recorded hash does NOT match off-chain canonical record!
  | "chain_unavailable";   // RPC node unreachable or timed out

export interface ChainSyncCursor {
  contract_name: string;
  contract_address: string;
  chain_id: number;
  last_processed_block: number;
  updated_at: string;
}

export interface DbChainEvent {
  id: string;
  event_name: string;
  contract_name: string;
  contract_address: string;
  block_number: number;
  tx_hash: string;
  log_index: number;
  entity_id: string;
  payload: Record<string, any>;
  created_at: string;
}

export interface InsertChainEvent {
  event_name: string;
  contract_name: string;
  contract_address: string;
  block_number: number;
  tx_hash: string;
  log_index: number;
  entity_id: string;
  payload: Record<string, any>;
}

export interface RelayerTransactionResult {
  txHash: string;
  blockNumber: number;
  status: "success" | "reverted";
  gasUsed?: string;
}

export interface SyncResult {
  contractName: string;
  fromBlock: number;
  toBlock: number;
  eventsProcessed: number;
  newEventsCount: number;
}
