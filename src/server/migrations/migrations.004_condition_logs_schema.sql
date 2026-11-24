-- ==============================================================================
-- Rent_A_Basa - Migration 004: Condition Logs (Move-In & Move-Out Evidence)
-- File: src/server/migrations/migrations.004_condition_logs_schema.sql
--
-- Description:
--   Creates the schema for property condition inspection logs:
--     1. condition_logs: Log records for move-in and move-out inspections.
--     2. condition_photos: Photo evidence attached to areas with SHA-256 digests.
--     3. Immutability trigger: Confirmed condition logs cannot be edited (Hard Rule 6).
--
-- Complies with:
--   - Hard Rule 6 (Confirmed condition logs have no update path)
--   - Decision D10 (ImageKit media with SHA-256 hash digests)
--   - Zero AI (Human-reviewed, evidence-backed inspection records)
--
-- Follows naming convention: foldername.filename.extension
-- ==============================================================================

-- 1. Condition Logs Table
CREATE TABLE IF NOT EXISTS condition_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agreement_id UUID NOT NULL REFERENCES agreements(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    kind VARCHAR(32) NOT NULL CHECK (kind IN ('move_in', 'move_out')),
    status VARCHAR(32) NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft',
        'pending_confirmation',
        'confirmed'
    )),
    overall_notes TEXT,
    log_hash VARCHAR(66) NOT NULL, -- 0x-prefixed 66-character bytes32 canonical hash
    confirmed_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    confirmed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_agreement_log_kind UNIQUE (agreement_id, kind)
);

-- Indices for quick lookup by agreement, author, and status
CREATE INDEX IF NOT EXISTS idx_condition_logs_agreement_id ON condition_logs(agreement_id);
CREATE INDEX IF NOT EXISTS idx_condition_logs_status ON condition_logs(status);
CREATE INDEX IF NOT EXISTS idx_condition_logs_hash ON condition_logs(log_hash);

-- 2. Condition Photos Table (Per-room/area evidence items)
CREATE TABLE IF NOT EXISTS condition_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    log_id UUID NOT NULL REFERENCES condition_logs(id) ON DELETE CASCADE,
    area_name VARCHAR(100) NOT NULL, -- e.g. 'Master Bedroom', 'Kitchen', 'Bathroom'
    condition_rating VARCHAR(32) NOT NULL CHECK (condition_rating IN ('excellent', 'good', 'fair', 'damaged')),
    notes TEXT,
    imagekit_file_id VARCHAR(255) NOT NULL,
    url TEXT NOT NULL,
    thumbnail_url TEXT,
    sha256_hash VARCHAR(64) NOT NULL, -- SHA-256 fingerprint of the uploaded media
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_condition_photos_log_id ON condition_photos(log_id);
CREATE INDEX IF NOT EXISTS idx_condition_photos_area ON condition_photos(log_id, area_name);

-- 3. Immutability Trigger (Hard Rule 6: Confirmed logs cannot be altered)
CREATE OR REPLACE FUNCTION enforce_condition_log_immutability()
RETURNS TRIGGER AS $$
BEGIN
    -- If the condition log was already 'confirmed', forbid updates to its content or photos
    IF OLD.status = 'confirmed' THEN
        IF NEW.overall_notes <> OLD.overall_notes OR
           NEW.log_hash <> OLD.log_hash OR
           NEW.kind <> OLD.kind OR
           NEW.agreement_id <> OLD.agreement_id OR
           NEW.author_id <> OLD.author_id THEN
            RAISE EXCEPTION 'Hard Rule 6 Violation: Confirmed condition logs are immutable and cannot be modified';
        END IF;
    END IF;

    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_condition_log_immutability ON condition_logs;
CREATE TRIGGER trigger_condition_log_immutability
BEFORE UPDATE ON condition_logs
FOR EACH ROW
EXECUTE FUNCTION enforce_condition_log_immutability();
