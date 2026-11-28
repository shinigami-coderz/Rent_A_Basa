/**
 * Rent_A_Basa - Move-Out Deposit Settlement & Deductions Validators
 * File: src/server/validators/validators.settlement.ts
 *
 * Description:
 *   Zod schemas for validating deduction proposals, itemized damage claims,
 *   tenant dispute responses, and mutual settlement signing.
 *
 * Rules:
 *   - Money: strictly positive numbers for deduction items.
 *   - Evidence: ImageKit URLs required for claims to provide non-repudiable proof.
 *   - Disputes: clear explanation required when tenant disputes an item.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { z } from "zod";
import { trustedMediaUrl } from "./validators.common";

/**
 * Validation schema for a single deduction claim proposed by landlord
 */
export const createDeductionItemSchema = z.object({
  areaName: z
    .string()
    .min(1, "Area name is required (e.g. Kitchen, Master Bedroom)")
    .max(100, "Area name cannot exceed 100 characters"),
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(255, "Title cannot exceed 255 characters"),
  description: z
    .string()
    .min(5, "Description must be at least 5 characters")
    .max(2000, "Description cannot exceed 2000 characters"),
  amountBdt: z
    .number()
    .positive("Deduction amount must be strictly greater than 0"),
  evidenceUrls: z
    .array(trustedMediaUrl("Evidence URL must be a valid HTTPS ImageKit link"))
    .min(1, "At least one evidence photo URL is required for deduction claims"),
});

export type CreateDeductionItemInput = z.infer<typeof createDeductionItemSchema>;

/**
 * Validation schema for creating or updating a deduction proposal
 */
export const createDeductionProposalSchema = z.object({
  landlordNotes: z
    .string()
    .max(2000, "Landlord notes cannot exceed 2000 characters")
    .optional()
    .nullable(),
  items: z
    .array(createDeductionItemSchema)
    .min(1, "At least one deduction item must be included in the proposal"),
});

export type CreateDeductionProposalInput = z.infer<
  typeof createDeductionProposalSchema
>;

/**
 * Validation schema for tenant response to a single deduction item
 */
export const respondDeductionItemSchema = z
  .object({
    itemId: z.string().uuid("Item ID must be a valid UUID"),
    response: z.enum(["accepted", "disputed"]),
    comment: z
      .string()
      .max(1000, "Comment cannot exceed 1000 characters")
      .optional()
      .nullable(),
    evidenceUrls: z
      .array(trustedMediaUrl("Evidence URL must be a valid HTTPS ImageKit link"))
      .optional()
      .default([]),
  })
  .refine(
    (data) => {
      if (data.response === "disputed") {
        return Boolean(data.comment && data.comment.trim().length >= 5);
      }
      return true;
    },
    {
      message: "A dispute explanation of at least 5 characters is required when disputing a deduction item",
      path: ["comment"],
    }
  );

export type RespondDeductionItemInput = z.infer<
  typeof respondDeductionItemSchema
>;

/**
 * Validation schema for tenant responding to a proposal
 */
export const respondDeductionProposalSchema = z.object({
  tenantResponseNotes: z
    .string()
    .max(2000, "Tenant response notes cannot exceed 2000 characters")
    .optional()
    .nullable(),
  responses: z
    .array(respondDeductionItemSchema)
    .min(1, "At least one item response must be provided"),
});

export type RespondDeductionProposalInput = z.infer<
  typeof respondDeductionProposalSchema
>;
