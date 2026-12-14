/**
 * Rent_A_Basa - Community Module Request Validation Schemas
 * File: src/server/validators/validators.community.ts
 *
 * Description:
 *   Zod schemas for managing residential building spaces, members,
 *   channels, real-time messages, and official broadcast notices.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { z } from "zod";

/**
 * Validation schema for creating a new residential community/building
 */
export const createCommunitySchema = z.object({
  name: z
    .string()
    .min(3, "Community name must be at least 3 characters")
    .max(255, "Community name cannot exceed 255 characters"),
  address: z
    .string()
    .min(5, "Address must be at least 5 characters")
    .max(500, "Address cannot exceed 500 characters"),
  area: z
    .string()
    .min(2, "Area name is required (e.g. Dhanmondi, Gulshan, Mirpur)")
    .max(100, "Area name cannot exceed 100 characters"),
});

export type CreateCommunityInput = z.infer<typeof createCommunitySchema>;

/**
 * Validation schema for adding a member to a community
 */
export const addCommunityMemberSchema = z.object({
  userId: z.string().uuid("User ID must be a valid UUID"),
  role: z.enum(["admin", "landlord", "tenant"]).default("tenant"),
  unitLabel: z
    .string()
    .max(100, "Unit label cannot exceed 100 characters")
    .optional()
    .nullable(),
});

export type AddCommunityMemberInput = z.infer<typeof addCommunityMemberSchema>;

/**
 * Validation schema for posting a message in a community channel
 */
export const postCommunityMessageSchema = z.object({
  body: z
    .string()
    .min(1, "Message cannot be empty")
    .max(2000, "Message cannot exceed 2000 characters"),
});

export type PostCommunityMessageInput = z.infer<
  typeof postCommunityMessageSchema
>;

/**
 * Validation schema for broadcasting a community notice
 */
export const createCommunityNoticeSchema = z.object({
  category: z
    .enum(["general", "urgent", "event", "maintenance"])
    .default("general"),
  title: z
    .string()
    .min(3, "Notice title must be at least 3 characters")
    .max(255, "Notice title cannot exceed 255 characters"),
  body: z
    .string()
    .min(5, "Notice body must be at least 5 characters")
    .max(5000, "Notice body cannot exceed 5000 characters"),
  pinned: z.boolean().optional().default(false),
});

export type CreateCommunityNoticeInput = z.infer<
  typeof createCommunityNoticeSchema
>;
