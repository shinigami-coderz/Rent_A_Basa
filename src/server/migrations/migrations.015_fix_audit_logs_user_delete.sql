-- ==============================================================================
-- Rent_A_Basa - Migration 015: Decouple audit_logs.user_id FK from DELETE users
-- File: src/server/migrations/migrations.015_fix_audit_logs_user_delete.sql
--
-- Description:
--   audit_logs is strictly append-only via trigger_audit_logs_append_only (Migration 012),
--   which blocks the ON DELETE SET NULL foreign-key update whenever an unverified
--   user account is purged. Dropping the FK constraint preserves the historical user_id
--   and strict append-only immutability on audit_logs while allowing unverified account cleanup.
-- ==============================================================================

ALTER TABLE audit_logs
DROP CONSTRAINT IF EXISTS audit_logs_user_id_fkey;
