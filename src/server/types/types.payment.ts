/**
 * Rent_A_Basa - Core Payment Domain Types
 * File: src/server/types/types.payment.ts
 *
 * Description:
 *   Shared TypeScript interfaces for rent payment schedules, off-chain payment records,
 *   and mutual confirmations.
 *
 * Complies with:
 *   - Hard Rule 1 (No money movement / records only)
 *   - Hard Rule 9 (Honest status reporting)
 *
 * Follows naming convention: foldername.filename.extension
 */

/**
 * Lifecycle status of a rent payment period
 */
export type PaymentStatus =
  | "upcoming"
  | "pending_confirmation"
  | "confirmed"
  | "overdue"
  | "disputed";

/**
 * Off-chain payment channels in Bangladesh
 */
export type PaymentMethod =
  | "bank_transfer"
  | "bkash"
  | "nagad"
  | "cash"
  | "other";

/**
 * Database representation of a row in the `payments` table
 */
export interface DbPayment {
  id: string;
  agreement_id: string;
  period_start_date: string | Date;
  period_end_date: string | Date;
  due_date: string | Date;
  amount_bdt: string; // PostgreSQL NUMERIC(12,2) returned as string
  status: PaymentStatus;
  payment_method: PaymentMethod | null;
  transaction_reference: string | null;
  notes: string | null;
  paid_at: Date | null;
  recorded_by: string | null;
  confirmed_at: Date | null;
  confirmed_by: string | null;
  receipt_file_url: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Payment record with joined participant details
 */
export interface PaymentWithParties extends DbPayment {
  recorded_by_name?: string | null;
  confirmed_by_name?: string | null;
  landlord_id?: string;
  tenant_id?: string;
}
