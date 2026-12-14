/**
 * Rent_A_Basa - Condition Log Request Validation Schemas
 * File: src/server/validators/validators.condition.ts
 *
 * Description:
 *   Zod schemas for creating, updating, and confirming property condition logs.
 *   Enforces area inspection ratings, ImageKit URLs, and 64-character SHA-256 digests.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { z } from "zod";
import { trustedMediaUrl } from "./validators.common";

/**
 * Permitted condition rating values
 */
export const conditionRatingSchema = z.enum([
  "excellent",
  "good",
  "fair",
  "damaged",
]);

/**
 * Validation schema for a single area condition photo evidence item
 */
export const conditionPhotoInputSchema = z.object({
  areaName: z
    .string()
    .min(2, "Area name must be at least 2 characters (e.g. Master Bedroom, Kitchen)")
    .max(100, "Area name cannot exceed 100 characters")
    .trim(),
  conditionRating: conditionRatingSchema,
  notes: z.string().max(1000, "Notes cannot exceed 1000 characters").optional().nullable(),
  imagekitFileId: z.string().min(1, "ImageKit file ID is required"),
  url: trustedMediaUrl("Valid HTTPS ImageKit photo URL is required"),
  thumbnailUrl: trustedMediaUrl("Valid HTTPS ImageKit thumbnail URL is required")
    .optional()
    .nullable(),
  sha256Hash: z
    .string()
    .regex(/^[a-f0-9]{64}$/i, "sha256Hash must be a 64-character hex digest"),
  sortOrder: z.number().int().default(0),
});

export type ConditionPhotoInput = z.infer<typeof conditionPhotoInputSchema>;

/**
 * Schema for creating a new move-in or move-out condition log
 */
export const createConditionLogSchema = z.object({
  kind: z.enum(["move_in", "move_out"]),
  overallNotes: z.string().max(3000, "Overall notes cannot exceed 3000 characters").optional().nullable(),
  photos: z
    .array(conditionPhotoInputSchema)
    .min(1, "At least one area photo evidence item is required to log condition"),
});

export type CreateConditionLogInput = z.infer<typeof createConditionLogSchema>;
