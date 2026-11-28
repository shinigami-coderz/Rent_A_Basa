/**
 * Rent_A_Basa - Payment Domain Services & Rent Ledger
 * File: src/server/services/services.payment.ts
 *
 * Description:
 *   Domain service managing rent schedules, off-chain payment records,
 *   and mutual counterparty confirmations.
 *
 * Rules:
 *   - Hard Rule 1 (No money movement): The platform never handles, escrows,
 *     or transfers funds. It merely records payments made off-chain.
 *   - Strict Authorization: Only the tenant can record a payment; only the
 *     landlord can confirm or dispute a payment.
 *   - Audit Logging: Every payment action is logged to the append-only audit trail.
 *
 * Follows naming convention: foldername.filename.extension
 */

import {
  seedAgreementRentSchedule,
  findPaymentsForAgreement,
  findPaymentById,
  recordPaymentSubmission,
  confirmPayment,
  disputePayment,
} from "../db/repositories/repositories.payment";
import { findAgreementById } from "../db/repositories/repositories.agreement";
import { agreementTermsSchema } from "../validators/validators.agreement";
import { recordAuditLog } from "../db/repositories/repositories.user";
import { generateRentSchedule } from "../lib/lib.rent-schedule";
import {
  RecordPaymentInput,
  recordPaymentInputSchema,
  DisputePaymentInput,
  disputePaymentInputSchema,
} from "../validators/validators.payment";
import { DbPayment, PaymentWithParties } from "../types/types.payment";

/**
 * Initializes and seeds the monthly rent schedule for an agreement.
 * Typically invoked when an agreement reaches 'locked' status or during migration.
 *
 * @param agreementId - Agreement UUID
 * @returns Array of seeded DbPayment rows
 */
export async function initializeRentScheduleForAgreement(
  agreementId: string
): Promise<DbPayment[]> {
  const agreement = await findAgreementById(agreementId);
  if (!agreement) {
    throw new Error(`Agreement with ID '${agreementId}' not found`);
  }

  // Generate schedule using deterministic money maths after validating stored terms schema defaults
  const parsedTerms = agreementTermsSchema.parse(agreement.terms_json);
  const scheduleItems = generateRentSchedule(agreementId, parsedTerms);

  // Seed payments table
  const seeded = await seedAgreementRentSchedule(agreementId, scheduleItems);

  return seeded;
}

/**
 * Retrieves the complete rent payment schedule for an agreement.
 * Enforces that caller is either the landlord or the tenant.
 *
 * @param userId - Caller UUID
 * @param agreementId - Agreement UUID
 * @returns Array of PaymentWithParties
 */
export async function getRentSchedule(
  userId: string,
  agreementId: string
): Promise<PaymentWithParties[]> {
  const agreement = await findAgreementById(agreementId);
  if (!agreement) {
    throw new Error(`Agreement with ID '${agreementId}' not found`);
  }

  if (userId !== agreement.landlord_id && userId !== agreement.tenant_id) {
    throw new Error("Unauthorized: Only agreement participants can view rent payments");
  }

  let payments = await findPaymentsForAgreement(agreementId);
  if (payments.length === 0 && agreement.status === "locked") {
    await initializeRentScheduleForAgreement(agreementId);
    payments = await findPaymentsForAgreement(agreementId);
  }

  return payments;
}

/**
 * Retrieves details for a single payment record, verifying user authorization.
 *
 * @param userId - Requesting user UUID
 * @param paymentId - Payment UUID
 * @returns PaymentWithParties
 */
export async function getPaymentDetails(
  userId: string,
  paymentId: string
): Promise<PaymentWithParties> {
  const payment = await findPaymentById(paymentId);
  if (!payment) {
    throw new Error(`Payment record with ID '${paymentId}' not found`);
  }

  if (userId !== payment.landlord_id && userId !== payment.tenant_id) {
    throw new Error("Unauthorized: Only agreement participants can view payment details");
  }

  return payment;
}

/**
 * Records an off-chain payment made by the tenant (e.g. bKash, bank transfer, cash).
 * Enforces that caller is the designated tenant of the agreement.
 *
 * @param userId - Requesting user UUID (must be the tenant)
 * @param paymentId - Payment UUID
 * @param input - Payment details (method, trxID, receipt URL, notes, paidAt)
 * @param auditContext - IP and user agent for audit logging
 * @returns Updated DbPayment row
 */
export async function recordOffChainPayment(
  userId: string,
  paymentId: string,
  input: RecordPaymentInput,
  auditContext?: { ipAddress?: string; userAgent?: string; agreementId?: string }
): Promise<DbPayment> {
  const validated = recordPaymentInputSchema.parse(input);

  const payment = await findPaymentById(paymentId);
  if (!payment) {
    throw new Error(`Payment record with ID '${paymentId}' not found`);
  }

  if (auditContext?.agreementId && payment.agreement_id !== auditContext.agreementId) {
    throw new Error("Payment record does not belong to the specified agreement");
  }

  // Enforce tenant authorization
  if (userId !== payment.tenant_id) {
    throw new Error("Unauthorized: Only the tenant can record a rent payment");
  }

  if (payment.status === "confirmed") {
    throw new Error("Payment is already confirmed by the landlord");
  }

  if (payment.status === "pending_confirmation") {
    throw new Error("Payment is already pending confirmation from the landlord");
  }

  const updated = await recordPaymentSubmission(paymentId, userId, validated);
  if (!updated) {
    throw new Error("Failed to record payment");
  }

  // Record audit log
  await recordAuditLog({
    userId,
    action: "PAYMENT_RECORDED",
    entityType: "payment",
    entityId: paymentId,
    payload: {
      agreementId: payment.agreement_id,
      amountBdt: payment.amount_bdt,
      paymentMethod: validated.paymentMethod,
      transactionReference: validated.transactionReference,
      dueDate: payment.due_date,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return updated;
}

/**
 * Confirms receipt of off-chain payment by the landlord.
 * Enforces that caller is the designated landlord of the agreement.
 *
 * @param userId - Requesting user UUID (must be the landlord)
 * @param paymentId - Payment UUID
 * @param auditContext - IP for audit logging
 * @returns Updated DbPayment row
 */
export async function confirmOffChainPayment(
  userId: string,
  paymentId: string,
  auditContext?: { ipAddress?: string }
): Promise<DbPayment> {
  const payment = await findPaymentById(paymentId);
  if (!payment) {
    throw new Error(`Payment record with ID '${paymentId}' not found`);
  }

  // Enforce landlord authorization
  if (userId !== payment.landlord_id) {
    throw new Error("Unauthorized: Only the landlord can confirm receipt of a rent payment");
  }

  if (payment.status !== "pending_confirmation") {
    throw new Error(`Cannot confirm payment with status: ${payment.status}`);
  }

  const updated = await confirmPayment(paymentId, userId);
  if (!updated) {
    throw new Error("Failed to confirm payment");
  }

  // Record audit log
  await recordAuditLog({
    userId,
    action: "PAYMENT_CONFIRMED",
    entityType: "payment",
    entityId: paymentId,
    payload: {
      agreementId: payment.agreement_id,
      amountBdt: payment.amount_bdt,
      confirmedBy: userId,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return updated;
}

/**
 * Disputes a reported payment by the landlord.
 * Enforces that caller is the designated landlord of the agreement.
 *
 * @param userId - Requesting user UUID (must be the landlord)
 * @param paymentId - Payment UUID
 * @param input - Dispute reason payload
 * @param auditContext - IP for audit logging
 * @returns Updated DbPayment row
 */
export async function disputeOffChainPayment(
  userId: string,
  paymentId: string,
  input: DisputePaymentInput,
  auditContext?: { ipAddress?: string }
): Promise<DbPayment> {
  const validated = disputePaymentInputSchema.parse(input);

  const payment = await findPaymentById(paymentId);
  if (!payment) {
    throw new Error(`Payment record with ID '${paymentId}' not found`);
  }

  // Enforce landlord authorization
  if (userId !== payment.landlord_id) {
    throw new Error("Unauthorized: Only the landlord can dispute a rent payment");
  }

  if (payment.status !== "pending_confirmation") {
    throw new Error(`Cannot dispute payment with status: ${payment.status}`);
  }

  const updated = await disputePayment(paymentId, validated.reason);
  if (!updated) {
    throw new Error("Failed to dispute payment");
  }

  // Record audit log
  await recordAuditLog({
    userId,
    action: "PAYMENT_DISPUTED",
    entityType: "payment",
    entityId: paymentId,
    payload: {
      agreementId: payment.agreement_id,
      amountBdt: payment.amount_bdt,
      disputeReason: validated.reason,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return updated;
}
