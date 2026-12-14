/**
 * Rent_A_Basa - Tenancy Review Request Validation Schemas
 * File: src/server/validators/validators.review.ts
 *
 * Description:
 *   Zod schemas for evaluating concluded tenancies, right-of-reply submissions,
 *   and administrative compliance revocations.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { z } from "zod";

/**
 * Validation schema for individual sub-category ratings (1-5 integer)
 */
export const categoryRatingsSchema = z.object({
  cleanliness: z.number().int().min(1).max(5).optional(),
  communication: z.number().int().min(1).max(5).optional(),
  timeliness: z.number().int().min(1).max(5).optional(),
  maintenance: z.number().int().min(1).max(5).optional(),
  fairness: z.number().int().min(1).max(5).optional(),
});

/**
 * Validation schema for submitting a new tenancy review
 */
export const createReviewSchema = z.object({
  agreementId: z.string().uuid("Agreement ID must be a valid UUID"),
  rating: z
    .number({ message: "Overall rating must be a number" })
    .int("Overall rating must be an integer")
    .min(1, "Rating must be between 1 and 5 stars")
    .max(5, "Rating must be between 1 and 5 stars"),
  reviewText: z
    .string()
    .min(10, "Review commentary must be at least 10 characters")
    .max(2000, "Review commentary cannot exceed 2000 characters"),
  categoryRatings: categoryRatingsSchema.optional().default({}),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;

/**
 * Validation schema for submitting a Right of Reply
 */
export const replyReviewSchema = z.object({
  replyText: z
    .string()
    .min(5, "Right of reply must be at least 5 characters")
    .max(2000, "Right of reply cannot exceed 2000 characters"),
});

export type ReplyReviewInput = z.infer<typeof replyReviewSchema>;

/**
 * Validation schema for admin revoking a defamatory review
 */
export const revokeReviewSchema = z.object({
  reason: z
    .string()
    .min(5, "Revocation reason must be at least 5 characters")
    .max(1000, "Revocation reason cannot exceed 1000 characters"),
});

export type RevokeReviewInput = z.infer<typeof revokeReviewSchema>;
