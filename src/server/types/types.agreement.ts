/**
 * Rent_A_Basa - Core Digital Tenancy Agreement Domain Types
 * File: src/server/types/types.agreement.ts
 *
 * Description:
 *   Shared TypeScript interfaces for tenancy agreements, signatures,
 *   lifecycle status, and blockchain anchoring states.
 *
 * Complies with:
 *   - Hard Rule 6 (Immutability of locked agreements)
 *   - Hard Rule 9 (Honest chain status reporting)
 *
 * Follows naming convention: foldername.filename.extension
 */

import { TemplateType, AgreementTerms } from "../validators/validators.agreement";

/**
 * Agreement lifecycle state machine
 */
export type AgreementStatus =
  | "draft"
  | "pending_confirmation"
  | "confirmed"
  | "locked"
  | "completed"
  | "terminated";

/**
 * Honest blockchain anchoring status (Hard Rule 9)
 */
export type ChainStatus =
  | "not_anchored"
  | "pending_confirmation"
  | "verified"
  | "mismatch"
  | "chain_unavailable";

/**
 * Represents a complete agreement row as persisted in the PostgreSQL `agreements` table.
 */
export interface DbAgreement {
  id: string;
  property_id: string | null;
  landlord_id: string;
  tenant_id: string;
  template_type: TemplateType;
  status: AgreementStatus;
  monthly_rent_bdt: string; // Stored as NUMERIC(12,2) in PostgreSQL
  deposit_bdt: string;      // Stored as NUMERIC(12,2) in PostgreSQL
  start_date: string | Date;
  end_date: string | Date;
  notice_period_days: number;
  rent_due_day: number;
  terms_json: AgreementTerms;
  agreement_hash: string;   // 0x-prefixed 66-character bytes32 Keccak/SHA-256 hash
  landlord_confirmed_at: Date | null;
  tenant_confirmed_at: Date | null;
  landlord_signed_at: Date | null;
  landlord_signature: string | null;
  tenant_signed_at: Date | null;
  tenant_signature: string | null;
  chain_status: ChainStatus;
  chain_tx_hash: string | null;
  contract_address: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Rich agreement representation with joined participant details
 */
export interface AgreementWithParties extends DbAgreement {
  landlord_name: string;
  landlord_email: string;
  landlord_phone: string;
  landlord_wallet: string;
  tenant_name: string;
  tenant_email: string;
  tenant_phone: string;
  tenant_wallet: string;
  property_title?: string | null;
  property_area?: string | null;
}
