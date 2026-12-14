-- ==============================================================================
-- Rent_A_Basa - Migration 013: Complete Immutability Trigger Hardening
-- File: src/server/migrations/migrations.013_immutability_completion.sql
--
-- Description:
--   Closes remaining Hard Rule 6 database trigger gaps identified in audit (F-03):
--     1. Adds `property_id`, `template_type`, `landlord_signed_at`, and
--        `tenant_signed_at` checks (with IS DISTINCT FROM) to
--        `enforce_agreement_immutability()`.
--     2. Replaces NULL-unsafe `<>` comparisons with `IS DISTINCT FROM` in
--        `enforce_condition_log_immutability()`, forbids status rollback from
--        'confirmed', and blocks DELETE on confirmed `condition_logs`.
--     3. Adds `BEFORE UPDATE OR DELETE` immutability trigger on `deduction_items`
--        when the parent `deduction_proposals` row is 'settled'.
-- ==============================================================================

-- 1. Complete Agreement Immutability Trigger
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
           NEW.landlord_signed_at IS DISTINCT FROM OLD.landlord_signed_at OR
           NEW.landlord_signature IS DISTINCT FROM OLD.landlord_signature OR
           NEW.tenant_signed_at IS DISTINCT FROM OLD.tenant_signed_at OR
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

-- 2. Harden Condition Log Immutability Trigger (NULL-safe IS DISTINCT FROM + status/delete guards)
CREATE OR REPLACE FUNCTION enforce_condition_log_immutability()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        IF OLD.status = 'confirmed' THEN
            RAISE EXCEPTION 'Hard Rule 6 Violation: Confirmed condition logs cannot be deleted';
        END IF;
        RETURN OLD;
    END IF;

    IF OLD.status = 'confirmed' THEN
        IF NEW.status IS DISTINCT FROM OLD.status OR
           NEW.overall_notes IS DISTINCT FROM OLD.overall_notes OR
           NEW.log_hash IS DISTINCT FROM OLD.log_hash OR
           NEW.kind IS DISTINCT FROM OLD.kind OR
           NEW.agreement_id IS DISTINCT FROM OLD.agreement_id OR
           NEW.author_id IS DISTINCT FROM OLD.author_id OR
           NEW.confirmed_by IS DISTINCT FROM OLD.confirmed_by OR
           NEW.confirmed_at IS DISTINCT FROM OLD.confirmed_at THEN
            RAISE EXCEPTION 'Hard Rule 6 Violation: Confirmed condition logs are immutable and cannot be modified';
        END IF;
    END IF;

    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_condition_log_immutability ON condition_logs;
CREATE TRIGGER trigger_condition_log_immutability
BEFORE UPDATE OR DELETE ON condition_logs
FOR EACH ROW
EXECUTE FUNCTION enforce_condition_log_immutability();

-- 3. Protect deduction_items belonging to settled deduction_proposals
CREATE OR REPLACE FUNCTION enforce_settled_deduction_items_immutability()
RETURNS TRIGGER AS $$
DECLARE
    parent_status VARCHAR(32);
BEGIN
    SELECT status INTO parent_status
    FROM deduction_proposals
    WHERE id = OLD.proposal_id;

    IF parent_status = 'settled' THEN
        RAISE EXCEPTION 'Hard Rule 6 Violation: Deduction items on a settled proposal are immutable and cannot be altered or deleted';
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_deduction_items_immutability ON deduction_items;
CREATE TRIGGER trigger_deduction_items_immutability
BEFORE UPDATE OR DELETE ON deduction_items
FOR EACH ROW
EXECUTE FUNCTION enforce_settled_deduction_items_immutability();
