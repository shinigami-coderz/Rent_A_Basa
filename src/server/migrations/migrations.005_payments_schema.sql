-- ==============================================================================
-- Rent_A_Basa - Migration 005: Payments & Rent Schedule Schema
-- File: src/server/migrations/migrations.005_payments_schema.sql
--
-- Description:
--   Creates the schema for off-chain rent payment records and schedule tracking:
--     1. payments: Monthly scheduled rent periods, payment recording, and confirmations.
--     2. payment_receipts: Attached evidence documents/photos (bank slips, bKash/Nagad SMS screenshots).
--
-- Rules:
--   - Hard Rule 1 (No money movement): The platform never handles or escrows funds.
--     It merely records payments made off-chain (cash, bank, MFS) and logs confirmations.
--   - Money strictly stored as NUMERIC(12,2) BDT (Zero floating-point).
--   - Payment statuses: 'upcoming', 'pending_confirmation', 'confirmed', 'overdue', 'disputed'.
--   - Payment methods: 'bank_transfer', 'bkash', 'nagad', 'cash', 'other'.
--
-- Follows naming convention: foldername.filename.extension
-- ==============================================================================

-- 1. Payments Table (Monthly Rent Schedule Entries)
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agreement_id UUID NOT NULL REFERENCES agreements(id) ON DELETE CASCADE,
    period_start_date DATE NOT NULL,
    period_end_date DATE NOT NULL,
    due_date DATE NOT NULL,
    amount_bdt NUMERIC(12, 2) NOT NULL CHECK (amount_bdt > 0),
    status VARCHAR(32) NOT NULL DEFAULT 'upcoming' CHECK (status IN (
        'upcoming',
        'pending_confirmation',
        'confirmed',
        'overdue',
        'disputed'
    )),
    payment_method VARCHAR(32) CHECK (payment_method IN (
        'bank_transfer',
        'bkash',
        'nagad',
        'cash',
        'other'
    )),
    transaction_reference VARCHAR(255),
    notes TEXT,
    paid_at TIMESTAMPTZ,
    recorded_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    confirmed_at TIMESTAMPTZ,
    confirmed_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    receipt_file_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_agreement_period UNIQUE (agreement_id, period_start_date)
);

-- Indices for rapid lookup by agreement, status, due_date, and confirmations
CREATE INDEX IF NOT EXISTS idx_payments_agreement_id ON payments(agreement_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_due_date ON payments(due_date);
CREATE INDEX IF NOT EXISTS idx_payments_period ON payments(agreement_id, period_start_date, period_end_date);

-- 2. Trigger to automatically maintain updated_at timestamp
CREATE OR REPLACE FUNCTION update_payments_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_payments_updated_at ON payments;
CREATE TRIGGER trigger_payments_updated_at
BEFORE UPDATE ON payments
FOR EACH ROW
EXECUTE FUNCTION update_payments_timestamp();
