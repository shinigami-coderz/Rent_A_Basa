-- ==============================================================================
-- Rent_A_Basa - Migration 010: Blockchain Event Indexing & Synchronization Schema
-- File: src/server/migrations/migrations.010_blockchain_sync_schema.sql
--
-- Description:
--   Establishes PostgreSQL infrastructure for:
--     1. chain_sync_cursor: Persistent block ingestion cursor per contract & chain.
--     2. chain_events: Idempotent historical ledger of captured on-chain events.
--     3. Off-chain table extensions: chain_tx_hash, chain_block_number, and chain_status
--        across agreements, payments, and reviews.
--
-- Complies with:
--   - Hard Rule 3: Testnet/local execution only.
--   - Hard Rule 9: Honest status reporting ('not_anchored', 'pending_confirmation', 'verified', 'mismatch', 'chain_unavailable').
--
-- Follows naming convention: foldername.filename.extension
-- ==============================================================================

-- 1. Chain Sync Cursor Table
CREATE TABLE IF NOT EXISTS chain_sync_cursor (
    contract_name VARCHAR(64) PRIMARY KEY,
    contract_address VARCHAR(42) NOT NULL,
    chain_id INT NOT NULL,
    last_processed_block BIGINT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Chain Events Audit Table (Idempotent Event Ledger)
CREATE TABLE IF NOT EXISTS chain_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_name VARCHAR(64) NOT NULL,
    contract_name VARCHAR(64) NOT NULL,
    contract_address VARCHAR(42) NOT NULL,
    block_number BIGINT NOT NULL,
    tx_hash VARCHAR(66) NOT NULL,
    log_index INT NOT NULL,
    entity_id VARCHAR(66) NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_chain_event_tx_log UNIQUE (tx_hash, log_index)
);

CREATE INDEX IF NOT EXISTS idx_chain_events_entity_id ON chain_events(entity_id);
CREATE INDEX IF NOT EXISTS idx_chain_events_block_number ON chain_events(block_number);
CREATE INDEX IF NOT EXISTS idx_chain_events_contract_name ON chain_events(contract_name);

-- 3. Extend agreements table with chain anchor columns if not present
ALTER TABLE agreements ADD COLUMN IF NOT EXISTS chain_tx_hash VARCHAR(66);
ALTER TABLE agreements ADD COLUMN IF NOT EXISTS chain_block_number BIGINT;

-- 4. Extend payments table with chain anchor columns
ALTER TABLE payments ADD COLUMN IF NOT EXISTS chain_tx_hash VARCHAR(66);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS chain_block_number BIGINT;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS chain_status VARCHAR(32) DEFAULT 'not_anchored';

-- 5. Extend reviews table with chain anchor columns
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS chain_tx_hash VARCHAR(66);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS chain_block_number BIGINT;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS chain_status VARCHAR(32) DEFAULT 'not_anchored';
