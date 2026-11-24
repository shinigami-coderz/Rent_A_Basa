/**
 * Rent_A_Basa - Core Condition Log Domain Types
 * File: src/server/types/types.condition.ts
 *
 * Description:
 *   Shared TypeScript interfaces for property condition inspection logs,
 *   area ratings, and photo evidence attachments.
 *
 * Complies with:
 *   - Hard Rule 6 (Confirmed condition logs have no update path)
 *   - Decision D10 (ImageKit media with SHA-256 hash digests)
 *
 * Follows naming convention: foldername.filename.extension
 */

/**
 * Inspection stage
 */
export type ConditionLogKind = "move_in" | "move_out";

/**
 * Inspection lifecycle status
 */
export type ConditionLogStatus = "draft" | "pending_confirmation" | "confirmed";

/**
 * Condition rating for an inspected area
 */
export type ConditionRating = "excellent" | "good" | "fair" | "damaged";

/**
 * Single photo evidence record in `condition_photos`
 */
export interface ConditionPhoto {
  id: string;
  log_id: string;
  area_name: string;
  condition_rating: ConditionRating;
  notes: string | null;
  imagekit_file_id: string;
  url: string;
  thumbnail_url: string | null;
  sha256_hash: string;
  sort_order: number;
  created_at: Date;
}

/**
 * Database representation of a row in `condition_logs`
 */
export interface DbConditionLog {
  id: string;
  agreement_id: string;
  author_id: string;
  kind: ConditionLogKind;
  status: ConditionLogStatus;
  overall_notes: string | null;
  log_hash: string; // 0x-prefixed 66-character bytes32 hash
  confirmed_by: string | null;
  confirmed_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Complete condition log with attached room/area evidence photos
 */
export interface ConditionLogWithPhotos extends DbConditionLog {
  photos: ConditionPhoto[];
  author_name?: string;
  confirmed_by_name?: string | null;
}
