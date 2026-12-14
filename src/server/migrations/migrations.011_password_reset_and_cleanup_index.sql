-- ==============================================================================
-- Rent_A_Basa - Migration 011: Password Reset & Unverified Account Cleanup
-- File: src/server/migrations/migrations.011_password_reset_and_cleanup_index.sql
--
-- Description:
--   1. Adds password reset token hash and expiration columns to `users`.
--   2. Adds partial indexes for rapid reset token lookup and daily purging of
--      unverified email accounts (`email_verified = FALSE`).
-- ==============================================================================

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS password_reset_token VARCHAR(255),
    ADD COLUMN IF NOT EXISTS password_reset_expires_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_users_password_reset_token
    ON users(password_reset_token)
    WHERE password_reset_token IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_users_unverified_cleanup
    ON users(created_at)
    WHERE email_verified = FALSE;
