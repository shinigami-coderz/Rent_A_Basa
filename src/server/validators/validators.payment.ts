/**
 * Rent_A_Basa - Payment Request Validation Schemas
 * File: src/server/validators/validators.payment.ts
 *
 * Description:
 *   Zod schemas for recording off-chain rent payments, attaching evidence
 *   receipt URLs, and filtering payment schedules.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { z } from "zod";
import { trustedMediaUrl } from "./validators.common";

/**
 * Allowed payment methods schema
 */
export const paymentMethodSchema = z.enum([
  "bank_transfer",
  "bkash",
  "nagad",
  "cash",
  "other",
]);

/**
 * Allowed payment status filter schema
 */
export const paymentStatusSchema = z.enum([
  "upcoming",
  "pending_confirmation",
  "confirmed",
  "overdue",
  "disputed",
]);

/**
 * Schema for recording an off-chain payment made by tenant
 */
export const recordPaymentInputSchema = z.object({
  paymentMethod: paymentMethodSchema,
  transactionReference: z
    .string()
    .max(100, "Transaction reference cannot exceed 100 characters")
    .optional()
    .nullable(),
  receiptFileUrl: trustedMediaUrl("Receipt must be a valid HTTPS ImageKit URL")
    .optional()
    .nullable(),
  notes: z
    .string()
    .max(500, "Notes cannot exceed 500 characters")
    .optional()
    .nullable(),
  paidAt: z
    .string()
    .datetime({ message: "paidAt must be a valid ISO 8601 timestamp" })
    .optional(),
});

export type RecordPaymentInput = z.infer<typeof recordPaymentInputSchema>;

/**
 * Schema for disputing a recorded payment
 */
export const disputePaymentInputSchema = z.object({
  reason: z
    .string()
    .min(5, "Dispute reason must be at least 5 characters")
    .max(500, "Dispute reason cannot exceed 500 characters")
    .trim(),
});

export type DisputePaymentInput = z.infer<typeof disputePaymentInputSchema>;
