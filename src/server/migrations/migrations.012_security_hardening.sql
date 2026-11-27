-- ==============================================================================
-- Rent_A_Basa - Migration 012: Security & Immutability Hardening
-- File: src/server/migrations/migrations.012_security_hardening.sql
--
-- Description:
--   1. Adds `token_version` to `users` for immediate JWT revocation on password reset.
--   2. Hardens `agreements` immutability triggers across locked/completed/terminated
--      states and blocks deletion of finalized agreements (Hard Rule 6).
--   3. Enforces database-level immutability on `condition_photos` belonging to confirmed
--      condition inspection logs (Hard Rule 6).
--   4. Enforces append-only immutability (no UPDATE or DELETE) on `audit_logs`.
-- ==============================================================================

-- 1. Monotonic token_version column for immediate access token revocation
ALTER TABLE users
ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;

-- 2. Harden Agreement Immutability Trigger (locked, completed, terminated)
CREATE OR REPLACE FUNCTION enforce_agreement_immutability()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status IN ('locked', 'completed', 'terminated') THEN
        IF NEW.status IS DISTINCT FROM OLD.status THEN
            -- Only locked -> completed or locked -> terminated transitions are permitted
            IF NOT (
                OLD.status = 'locked' AND NEW.status IN ('completed', 'terminated')
            ) THEN
                RAISE EXCEPTION 'Hard Rule 6 Violation: Finalized agreement status cannot revert from % to %', OLD.status, NEW.status;
            END IF;
        END IF;

        IF NEW.terms_json IS DISTINCT FROM OLD.terms_json OR
           NEW.agreement_hash IS DISTINCT FROM OLD.agreement_hash OR
           NEW.monthly_rent_bdt IS DISTINCT FROM OLD.monthly_rent_bdt OR
           NEW.deposit_bdt IS DISTINCT FROM OLD.deposit_bdt OR
           NEW.landlord_id IS DISTINCT FROM OLD.landlord_id OR
           NEW.tenant_id IS DISTINCT FROM OLD.tenant_id OR
           NEW.start_date IS DISTINCT FROM OLD.start_date OR
           NEW.end_date IS DISTINCT FROM OLD.end_date OR
           NEW.notice_period_days IS DISTINCT FROM OLD.notice_period_days OR
           NEW.rent_due_day IS DISTINCT FROM OLD.rent_due_day OR
           NEW.landlord_signature IS DISTINCT FROM OLD.landlord_signature OR
           NEW.tenant_signature IS DISTINCT FROM OLD.tenant_signature THEN
            RAISE EXCEPTION 'Hard Rule 6 Violation: Finalized agreement terms, parties, signatures, and hashes are immutable';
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

CREATE OR REPLACE FUNCTION prevent_locked_agreement_delete()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status IN ('locked', 'completed', 'terminated') THEN
        RAISE EXCEPTION 'Hard Rule 6 Violation: Finalized agreements cannot be deleted';
    END IF;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_prevent_agreement_delete ON agreements;
CREATE TRIGGER trigger_prevent_agreement_delete
BEFORE DELETE ON agreements
FOR EACH ROW
EXECUTE FUNCTION prevent_locked_agreement_delete();

-- 3. Protect condition_photos belonging to confirmed condition logs
CREATE OR REPLACE FUNCTION enforce_confirmed_condition_photos_immutability()
RETURNS TRIGGER AS $$
DECLARE
    parent_status VARCHAR(32);
BEGIN
    SELECT status INTO parent_status
    FROM condition_logs
    WHERE id = OLD.log_id;

    IF parent_status = 'confirmed' THEN
        RAISE EXCEPTION 'Hard Rule 6 Violation: Photos on a confirmed condition log are immutable and cannot be altered or deleted';
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_condition_photos_immutability ON condition_photos;
CREATE TRIGGER trigger_condition_photos_immutability
BEFORE UPDATE OR DELETE ON condition_photos
FOR EACH ROW
EXECUTE FUNCTION enforce_confirmed_condition_photos_immutability();

-- 4. Enforce append-only immutability on audit_logs
CREATE OR REPLACE FUNCTION enforce_audit_logs_append_only()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Security Violation: audit_logs is strictly append-only and cannot be updated or deleted';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_audit_logs_append_only ON audit_logs;
CREATE TRIGGER trigger_audit_logs_append_only
BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW
EXECUTE FUNCTION enforce_audit_logs_append_only();
