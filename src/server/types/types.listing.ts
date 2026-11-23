/**
 * Rent_A_Basa - Core Listing Domain Types
 * File: src/server/types/types.listing.ts
 *
 * Description:
 *   Shared TypeScript interfaces for rental listings, property categories,
 *   filtering query params, and photo attachments.
 *
 * Follows naming convention: foldername.filename.extension
 */

/**
 * Supported property types
 */
export type PropertyType = "flat" | "room" | "sublet" | "duplex" | "commercial";

/**
 * Listing intent kind
 */
export type ListingKind = "vacancy" | "tenant_request";

/**
 * Lifecycle status of a listing
 */
export type ListingStatus = "draft" | "active" | "rented" | "paused" | "archived";

/**
 * Standard amenities available in Bangladeshi residential properties
 */
export type Amenity =
  | "lift"
  | "generator"
  | "gas_line"
  | "cylinder_gas"
  | "cctv"
  | "parking"
  | "security_guard"
  | "wifi"
  | "furnished";

/**
 * Photo attachment metadata stored in `listing_photos`
 */
export interface ListingPhoto {
  id: string;
  listing_id: string;
  imagekit_file_id: string;
  url: string;
  thumbnail_url: string | null;
  sort_order: number;
  created_at: Date;
}

/**
 * Database representation of a rental listing row in `listings` table
 */
export interface DbListing {
  id: string;
  author_id: string;
  kind: ListingKind;
  title: string;
  description: string;
  property_type: PropertyType;
  area: string;
  address: string;
  monthly_rent_bdt: string; // Stored as string from PostgreSQL NUMERIC(12,2)
  deposit_bdt: string;      // Stored as string from PostgreSQL NUMERIC(12,2)
  bedrooms: number;
  bathrooms: number;
  sqft: number | null;
  amenities: string[];
  available_from: string | Date;
  status: ListingStatus;
  created_at: Date;
  updated_at: Date;
}

/**
 * Rich listing object returned to API consumers including attached photos & author info
 */
export interface ListingWithPhotos extends DbListing {
  photos: ListingPhoto[];
  author_name?: string;
  author_phone?: string;
}
