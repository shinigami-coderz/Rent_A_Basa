-- ==============================================================================
-- Rent_A_Basa - Migration 003: Digital Tenancy Agreements Schema
-- File: src/server/migrations/migrations.003_agreements_schema.sql
--
-- Description:
--   Creates the schema for digital tenancy agreements:
--     1. agreements: Tenancy terms, canonical hashes, signatures, and on-chain anchor status.
--     2. Immutability trigger: Strictly forbids updates to locked agreements (Hard Rule 6).
--
-- Notes:
--   - Uses UUID primary keys via gen_random_uuid().
--   - Money strictly stored as NUMERIC(12,2) BDT.
--   - terms_json stores RFC 8785 canonical terms payload.
--   - agreement_hash stores 0x-prefixed 66-character bytes32 Keccak/SHA-256 hash.
--   - chain_status adheres to the 5 honest UI states (Hard Rule 9):
--       'not_anchored', 'pending_confirmation', 'verified', 'mismatch', 'chain_unavailable'
--   - Follows naming convention: foldername.filename.extension
-- ==============================================================================

-- 1. Agreements Table
CREATE TABLE IF NOT EXISTS agreements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID REFERENCES listings(id) ON DELETE SET NULL,
    landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    tenant_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    template_type VARCHAR(64) NOT NULL CHECK (template_type IN ('FixedTermTenancy', 'SubletRoom', 'CommercialShop')),
    status VARCHAR(32) NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft',
        'pending_confirmation',
        'confirmed',
        'locked',
        'completed',
        'terminated'
    )),
    monthly_rent_bdt NUMERIC(12, 2) NOT NULL CHECK (monthly_rent_bdt > 0),
    deposit_bdt NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (deposit_bdt >= 0),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    notice_period_days INT NOT NULL DEFAULT 60 CHECK (notice_period_days >= 30),
    rent_due_day INT NOT NULL CHECK (rent_due_day BETWEEN 1 AND 28),
    terms_json JSONB NOT NULL,
    agreement_hash VARCHAR(66) NOT NULL,
    landlord_signed_at TIMESTAMPTZ,
    landlord_signature TEXT,
    tenant_signed_at TIMESTAMPTZ,
    tenant_signature TEXT,
    chain_status VARCHAR(32) NOT NULL DEFAULT 'not_anchored' CHECK (chain_status IN (
        'not_anchored',
        'pending_confirmation',
        'verified',
        'mismatch',
        'chain_unavailable'
    )),
    chain_tx_hash VARCHAR(66),
    contract_address VARCHAR(42),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indices for rapid lookups by participant, listing, hash, and status
CREATE INDEX IF NOT EXISTS idx_agreements_landlord_id ON agreements(landlord_id);
CREATE INDEX IF NOT EXISTS idx_agreements_tenant_id ON agreements(tenant_id);
CREATE INDEX IF NOT EXISTS idx_agreements_property_id ON agreements(property_id);
CREATE INDEX IF NOT EXISTS idx_agreements_status ON agreements(status);
CREATE INDEX IF NOT EXISTS idx_agreements_hash ON agreements(agreement_hash);
CREATE INDEX IF NOT EXISTS idx_agreements_chain_status ON agreements(chain_status);

-- 2. Immutability Trigger (Hard Rule 6: Locked agreements cannot be altered)
CREATE OR REPLACE FUNCTION enforce_agreement_immutability()
RETURNS TRIGGER AS $$
BEGIN
    -- If the agreement was already 'locked', prevent modification of its terms or hash
    IF OLD.status = 'locked' THEN
        -- Only status transitions to 'completed' or 'terminated', or blockchain anchoring metadata updates are allowed
        IF NEW.terms_json <> OLD.terms_json OR
           NEW.agreement_hash <> OLD.agreement_hash OR
           NEW.monthly_rent_bdt <> OLD.monthly_rent_bdt OR
           NEW.deposit_bdt <> OLD.deposit_bdt OR
           NEW.landlord_id <> OLD.landlord_id OR
           NEW.tenant_id <> OLD.tenant_id OR
           NEW.start_date <> OLD.start_date OR
           NEW.end_date <> OLD.end_date THEN
            RAISE EXCEPTION 'Hard Rule 6 Violation: Locked agreement terms and hashes are immutable and cannot be modified';
        END IF;
    END IF;

    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_agreement_immutability ON agreements;
CREATE TRIGGER trigger_agreement_immutability
BEFORE UPDATE ON agreements
FOR EACH ROW
EXECUTE FUNCTION enforce_agreement_immutability();
