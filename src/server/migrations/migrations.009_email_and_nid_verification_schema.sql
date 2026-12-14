-- Migration 009: Email and NID Verification Schema
-- Implements two-tier verification:
-- Tier 1: Mandatory Email verification before application access
-- Tier 2: NID verification before listing properties or entering rental agreements (landlord & tenant)

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS email_verification_token VARCHAR(255),
    ADD COLUMN IF NOT EXISTS email_verification_expires_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS nid_front_photo_url TEXT,
    ADD COLUMN IF NOT EXISTS nid_back_photo_url TEXT,
    ADD COLUMN IF NOT EXISTS nid_verified BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS nid_verified_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS nid_verification_status VARCHAR(20) NOT NULL DEFAULT 'none' CHECK (nid_verification_status IN ('none', 'pending', 'verified', 'rejected')),
    ADD COLUMN IF NOT EXISTS nid_rejection_reason TEXT;

CREATE INDEX IF NOT EXISTS idx_users_email_verified ON users(email_verified);
CREATE INDEX IF NOT EXISTS idx_users_nid_verified ON users(nid_verified);
CREATE INDEX IF NOT EXISTS idx_users_nid_verification_status ON users(nid_verification_status);

CREATE TABLE IF NOT EXISTS verification_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    verification_type VARCHAR(32) NOT NULL DEFAULT 'nid',
    nid_number_encrypted BYTEA,
    nid_front_photo_url TEXT NOT NULL,
    nid_back_photo_url TEXT NOT NULL,
    full_name VARCHAR(255),
    date_of_birth DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_verification_requests_user_id ON verification_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_verification_requests_status ON verification_requests(status);
