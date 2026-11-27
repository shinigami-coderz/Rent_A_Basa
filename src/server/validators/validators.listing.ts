/**
 * Rent_A_Basa - Listing Input Validation Schemas
 * File: src/server/validators/validators.listing.ts
 *
 * Description:
 *   Zod schemas for creating, updating, and querying property listings.
 *   Enforces positive money constraints, area normalization, and amenity validation.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { z } from "zod";
import { trustedMediaUrl } from "./validators.common";

/**
 * Permitted property types enum schema
 */
export const propertyTypeSchema = z.enum([
  "flat",
  "room",
  "sublet",
  "duplex",
  "commercial",
]);

/**
 * Listing photo input schema
 */
export const listingPhotoInputSchema = z.object({
  imagekitFileId: z.string().min(1, "ImageKit file ID is required"),
  url: trustedMediaUrl("Valid HTTPS ImageKit photo URL is required"),
  thumbnailUrl: trustedMediaUrl("Valid HTTPS ImageKit thumbnail URL is required")
    .optional()
    .nullable(),
  sortOrder: z.number().int().default(0),
});

/**
 * Schema for creating a new rental listing
 */
export const createListingSchema = z.object({
  kind: z.enum(["vacancy", "tenant_request"]).default("vacancy"),
  title: z
    .string()
    .min(5, "Title must be at least 5 characters long")
    .max(200, "Title cannot exceed 200 characters")
    .trim(),
  description: z
    .string()
    .min(20, "Description must be at least 20 characters long")
    .max(5000, "Description cannot exceed 5000 characters")
    .trim(),
  propertyType: propertyTypeSchema,
  area: z
    .string()
    .min(2, "Area is required (e.g. Dhanmondi, Mirpur)")
    .max(100, "Area cannot exceed 100 characters")
    .trim(),
  address: z
    .string()
    .min(5, "Address must be at least 5 characters")
    .max(500, "Address cannot exceed 500 characters")
    .trim(),
  monthlyRentBdt: z
    .number()
    .positive("Monthly rent must be a positive number in BDT")
    .max(10000000, "Monthly rent exceeds limit"),
  depositBdt: z
    .number()
    .nonnegative("Deposit cannot be negative")
    .default(0),
  bedrooms: z.number().int().min(0, "Bedrooms cannot be negative").default(1),
  bathrooms: z.number().int().min(0, "Bathrooms cannot be negative").default(1),
  sqft: z.number().int().positive("Square footage must be positive").optional().nullable(),
  amenities: z.array(z.string()).default([]),
  availableFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Available date must be YYYY-MM-DD"),
  photos: z.array(listingPhotoInputSchema).optional().default([]),
});

export type CreateListingInput = z.infer<typeof createListingSchema>;

/**
 * Schema for querying and filtering listings
 */
export const listingFilterSchema = z.object({
  q: z.string().optional(),
  area: z.string().optional(),
  propertyType: propertyTypeSchema.optional(),
  minRent: z.coerce.number().nonnegative().optional(),
  maxRent: z.coerce.number().positive().optional(),
  bedrooms: z.coerce.number().int().min(0).optional(),
  status: z.enum(["active", "rented", "paused", "archived"]).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(50).optional(),
});

export type ListingFilterInput = z.infer<typeof listingFilterSchema>;
