-- ==============================================================================
-- Rent_A_Basa - Migration 014: Mutual Agreement Confirmation Tracking
-- File: src/server/migrations/migrations.014_mutual_agreement_confirmation.sql
--
-- Description:
--   Tracks individual confirmation timestamps for both landlord and tenant so
--   both parties must confirm a draft agreement before advancing to 'confirmed'
--   and cryptographic signing (OQ-06).
-- ==============================================================================

ALTER TABLE agreements
ADD COLUMN IF NOT EXISTS landlord_confirmed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS tenant_confirmed_at TIMESTAMPTZ;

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
           NEW.property_id IS DISTINCT FROM OLD.property_id OR
           NEW.template_type IS DISTINCT FROM OLD.template_type OR
           NEW.start_date IS DISTINCT FROM OLD.start_date OR
           NEW.end_date IS DISTINCT FROM OLD.end_date OR
           NEW.notice_period_days IS DISTINCT FROM OLD.notice_period_days OR
           NEW.rent_due_day IS DISTINCT FROM OLD.rent_due_day OR
           NEW.landlord_confirmed_at IS DISTINCT FROM OLD.landlord_confirmed_at OR
           NEW.tenant_confirmed_at IS DISTINCT FROM OLD.tenant_confirmed_at OR
           NEW.landlord_signed_at IS DISTINCT FROM OLD.landlord_signed_at OR
           NEW.landlord_signature IS DISTINCT FROM OLD.landlord_signature OR
           NEW.tenant_signed_at IS DISTINCT FROM OLD.tenant_signed_at OR
           NEW.tenant_signature IS DISTINCT FROM OLD.tenant_signature THEN
            RAISE EXCEPTION 'Hard Rule 6 Violation: Finalized agreement terms, parties, confirmations, signatures, and hashes are immutable';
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
