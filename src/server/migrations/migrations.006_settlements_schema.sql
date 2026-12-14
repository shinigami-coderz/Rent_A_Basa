-- ==============================================================================
-- Rent_A_Basa - Migration 006: Move-Out Deductions & Deposit Settlement Schema
-- File: src/server/migrations/migrations.006_settlements_schema.sql
--
-- Description:
--   Creates the schema for move-out deductions and final deposit settlement:
--     1. deduction_proposals: Versioned deduction proposals submitted by landlords.
--     2. deduction_items: Itemized damage claims with attached photo evidence.
--     3. settlements: Final balance statement enforcing Original Deposit == Deductions + Refund.
--     4. Immutability trigger: Settled proposals and final settlements cannot be modified (Hard Rule 6).
--
-- Complies with:
--   - Hard Rule 1 (No money movement: ledger/settlement record only)
--   - Hard Rule 6 (Immutability of settled records)
--   - Mathematical balance invariant: Original Deposit == Deductions + Refund
--   - Money: numeric(12,2) BDT
--
-- Follows naming convention: foldername.filename.extension
-- ==============================================================================

-- 1. Deduction Proposals Table
CREATE TABLE IF NOT EXISTS deduction_proposals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agreement_id UUID NOT NULL REFERENCES agreements(id) ON DELETE CASCADE,
    landlord_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    tenant_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    version INT NOT NULL DEFAULT 1,
    status VARCHAR(32) NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft',
        'proposed',
        'tenant_responded',
        'revised',
        'settled'
    )),
    deposit_bdt NUMERIC(12,2) NOT NULL CHECK (deposit_bdt >= 0),
    total_deductions_bdt NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (total_deductions_bdt >= 0),
    refund_to_tenant_bdt NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (refund_to_tenant_bdt >= 0),
    disputed_amount_bdt NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (disputed_amount_bdt >= 0),
    proposal_hash VARCHAR(66), -- 0x-prefixed 66-character bytes32 canonical hash
    landlord_notes TEXT,
    tenant_response_notes TEXT,
    settled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT check_proposal_deposit_limit CHECK (total_deductions_bdt <= deposit_bdt)
);

CREATE INDEX IF NOT EXISTS idx_deduction_proposals_agreement_id ON deduction_proposals(agreement_id);
CREATE INDEX IF NOT EXISTS idx_deduction_proposals_status ON deduction_proposals(status);

-- 2. Deduction Items Table (Itemized damage claims)
CREATE TABLE IF NOT EXISTS deduction_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    proposal_id UUID NOT NULL REFERENCES deduction_proposals(id) ON DELETE CASCADE,
    area_name VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    amount_bdt NUMERIC(12,2) NOT NULL CHECK (amount_bdt > 0),
    evidence_urls TEXT[] NOT NULL DEFAULT '{}',
    status VARCHAR(32) NOT NULL DEFAULT 'proposed' CHECK (status IN (
        'proposed',
        'accepted',
        'disputed'
    )),
    tenant_response VARCHAR(32) CHECK (tenant_response IN ('accepted', 'disputed')),
    tenant_comment TEXT,
    tenant_evidence_urls TEXT[] NOT NULL DEFAULT '{}',
    responded_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deduction_items_proposal_id ON deduction_items(proposal_id);
CREATE INDEX IF NOT EXISTS idx_deduction_items_status ON deduction_items(status);

-- 3. Final Settlements Table
CREATE TABLE IF NOT EXISTS settlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agreement_id UUID NOT NULL REFERENCES agreements(id) ON DELETE CASCADE,
    proposal_id UUID NOT NULL REFERENCES deduction_proposals(id) ON DELETE RESTRICT,
    deposit_bdt NUMERIC(12,2) NOT NULL CHECK (deposit_bdt >= 0),
    retained_by_landlord_bdt NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (retained_by_landlord_bdt >= 0),
    refund_to_tenant_bdt NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (refund_to_tenant_bdt >= 0),
    disputed_amount_bdt NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (disputed_amount_bdt >= 0),
    settlement_hash VARCHAR(66) NOT NULL, -- 0x-prefixed 66-character bytes32 canonical hash
    landlord_signed_at TIMESTAMPTZ,
    tenant_signed_at TIMESTAMPTZ,
    status VARCHAR(32) NOT NULL DEFAULT 'pending_signatures' CHECK (status IN (
        'pending_signatures',
        'settled'
    )),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT check_settlement_balance CHECK (retained_by_landlord_bdt + refund_to_tenant_bdt = deposit_bdt),
    CONSTRAINT unique_settlement_per_agreement UNIQUE (agreement_id)
);

CREATE INDEX IF NOT EXISTS idx_settlements_agreement_id ON settlements(agreement_id);
CREATE INDEX IF NOT EXISTS idx_settlements_status ON settlements(status);
CREATE INDEX IF NOT EXISTS idx_settlements_hash ON settlements(settlement_hash);

-- 4. Immutability Trigger (Hard Rule 6: Settled records have no update path)
CREATE OR REPLACE FUNCTION enforce_settlement_immutability()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status = 'settled' THEN
        RAISE EXCEPTION 'Hard Rule 6 Violation: Settled deposit records are immutable and cannot be updated or deleted';
    END IF;

    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_settlement_immutability ON settlements;
CREATE TRIGGER trigger_settlement_immutability
BEFORE UPDATE OR DELETE ON settlements
FOR EACH ROW
EXECUTE FUNCTION enforce_settlement_immutability();

DROP TRIGGER IF EXISTS trigger_proposal_settled_immutability ON deduction_proposals;
CREATE TRIGGER trigger_proposal_settled_immutability
BEFORE UPDATE OR DELETE ON deduction_proposals
FOR EACH ROW
EXECUTE FUNCTION enforce_settlement_immutability();
