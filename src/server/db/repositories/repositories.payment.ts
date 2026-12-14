/**
 * Rent_A_Basa - Payment Database Repository
 * File: src/server/db/repositories/repositories.payment.ts
 *
 * Description:
 *   Data access layer for rent schedules, payment records, and mutual confirmations.
 *   Provides parameterized PostgreSQL queries for schedule seeding, payment reporting,
 *   counterparty confirmations, and disputes.
 *
 * Complies with:
 *   - Hard Rule 1 (No money movement / records only)
 *   - Money: numeric(12,2) BDT
 *
 * Follows naming convention: foldername.filename.extension
 */

import { query, withTransaction } from "../db.client";
import {
  DbPayment,
  PaymentWithParties,
  PaymentStatus,
} from "../../types/types.payment";
import { ScheduledRentPayment } from "../../lib/lib.rent-schedule";
import { RecordPaymentInput } from "../../validators/validators.payment";

/**
 * Seeds the complete monthly payment schedule for an agreement inside a single transaction.
 *
 * @param agreementId - Agreement UUID
 * @param scheduleItems - Generated schedule entries from lib.rent-schedule
 * @returns Array of created DbPayment rows
 */
export async function seedAgreementRentSchedule(
  agreementId: string,
  scheduleItems: ScheduledRentPayment[]
): Promise<DbPayment[]> {
  return withTransaction(async (client) => {
    const insertedPayments: DbPayment[] = [];

    for (const item of scheduleItems) {
      const sql = `
        INSERT INTO payments (
          agreement_id, period_start_date, period_end_date, due_date,
          amount_bdt, status
        ) VALUES (
          $1, $2, $3, $4,
          $5, 'upcoming'
        )
        ON CONFLICT (agreement_id, period_start_date) DO UPDATE
        SET amount_bdt = EXCLUDED.amount_bdt, due_date = EXCLUDED.due_date
        RETURNING *;
      `;

      const values = [
        agreementId,
        item.periodStartDate,
        item.periodEndDate,
        item.dueDate,
        item.amountBdt,
      ];

      const result = await client.query<DbPayment>(sql, values);
      insertedPayments.push(result.rows[0]);
    }

    return insertedPayments;
  });
}

/**
 * Lists all payment records for an agreement ordered chronologically.
 *
 * @param agreementId - Agreement UUID
 * @returns Array of PaymentWithParties
 */
export async function findPaymentsForAgreement(
  agreementId: string
): Promise<PaymentWithParties[]> {
  const sql = `
    SELECT 
      p.*,
      rec.name as recorded_by_name,
      cnf.name as confirmed_by_name,
      a.landlord_id,
      a.tenant_id
    FROM payments p
    JOIN agreements a ON p.agreement_id = a.id
    LEFT JOIN users rec ON p.recorded_by = rec.id
    LEFT JOIN users cnf ON p.confirmed_by = cnf.id
    WHERE p.agreement_id = $1
    ORDER BY p.period_start_date ASC;
  `;

  const result = await query<PaymentWithParties>(sql, [agreementId]);
  return result.rows;
}

/**
 * Retrieves a single payment record by ID with joined participant information.
 *
 * @param paymentId - Payment UUID
 * @returns PaymentWithParties or null if not found
 */
export async function findPaymentById(
  paymentId: string
): Promise<PaymentWithParties | null> {
  const sql = `
    SELECT 
      p.*,
      rec.name as recorded_by_name,
      cnf.name as confirmed_by_name,
      a.landlord_id,
      a.tenant_id
    FROM payments p
    JOIN agreements a ON p.agreement_id = a.id
    LEFT JOIN users rec ON p.recorded_by = rec.id
    LEFT JOIN users cnf ON p.confirmed_by = cnf.id
    WHERE p.id = $1
    LIMIT 1;
  `;

  const result = await query<PaymentWithParties>(sql, [paymentId]);
  return result.rows[0] || null;
}

/**
 * Records an off-chain payment reported by the tenant.
 * Updates status to 'pending_confirmation' awaiting landlord review.
 *
 * @param paymentId - Payment UUID
 * @param userId - Reporting tenant user UUID
 * @param input - Payment details (method, trxID, receipt URL, notes, paidAt)
 * @returns Updated DbPayment row
 */
export async function recordPaymentSubmission(
  paymentId: string,
  userId: string,
  input: RecordPaymentInput
): Promise<DbPayment | null> {
  const sql = `
    UPDATE payments
    SET 
      status = 'pending_confirmation',
      payment_method = $1,
      transaction_reference = $2,
      receipt_file_url = $3,
      notes = $4,
      paid_at = COALESCE($5::timestamptz, NOW()),
      recorded_by = $6,
      updated_at = NOW()
    WHERE id = $7 AND status IN ('upcoming', 'overdue', 'disputed')
    RETURNING *;
  `;

  const values = [
    input.paymentMethod,
    input.transactionReference || null,
    input.receiptFileUrl || null,
    input.notes || null,
    input.paidAt || null,
    userId,
    paymentId,
  ];

  const result = await query<DbPayment>(sql, values);
  return result.rows[0] || null;
}

/**
 * Confirms receipt of off-chain payment by the counterparty (landlord).
 * Updates status to 'confirmed'.
 *
 * @param paymentId - Payment UUID
 * @param confirmedByUserId - Landlord user UUID
 * @returns Updated DbPayment row
 */
export async function confirmPayment(
  paymentId: string,
  confirmedByUserId: string
): Promise<DbPayment | null> {
  const sql = `
    UPDATE payments
    SET 
      status = 'confirmed',
      confirmed_by = $1,
      confirmed_at = NOW(),
      updated_at = NOW()
    WHERE id = $2 AND status = 'pending_confirmation'
    RETURNING *;
  `;

  const result = await query<DbPayment>(sql, [confirmedByUserId, paymentId]);
  return result.rows[0] || null;
}

/**
 * Disputed a recorded payment by the counterparty (landlord).
 * Updates status to 'disputed' and appends dispute reason to notes.
 *
 * @param paymentId - Payment UUID
 * @param reason - Explanation of dispute
 * @returns Updated DbPayment row
 */
export async function disputePayment(
  paymentId: string,
  reason: string
): Promise<DbPayment | null> {
  const sql = `
    UPDATE payments
    SET 
      status = 'disputed',
      notes = CASE 
        WHEN notes IS NULL OR notes = '' THEN CONCAT('Dispute: ', $1::text)
        ELSE CONCAT(notes, ' | Dispute: ', $1::text)
      END,
      updated_at = NOW()
    WHERE id = $2 AND status = 'pending_confirmation'
    RETURNING *;
  `;

  const result = await query<DbPayment>(sql, [reason.trim(), paymentId]);
  return result.rows[0] || null;
}
