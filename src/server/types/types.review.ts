/**
 * Rent_A_Basa - Tenancy Review Domain Types
 * File: src/server/types/types.review.ts
 *
 * Description:
 *   Domain interfaces and types for concluded tenancy reviews, bilateral ratings,
 *   sub-category evaluations, right-of-reply, and canonical on-chain hash anchors.
 *
 * Rules:
 *   - Decision D22 (Off-chain text with on-chain hash anchor + 1-5 integer rating).
 *   - Decision D23 (Strict tenancy link: only completed tenancies can be reviewed).
 *   - Decision D24 (Right of reply and administrative moderation/revocation).
 *
 * Follows naming convention: foldername.filename.extension
 */

/**
 * Review role direction
 */
export type ReviewRole = "tenant_to_landlord" | "landlord_to_tenant";

/**
 * Sub-category breakdown ratings (1 to 5 integers)
 */
export interface CategoryRatings {
  cleanliness?: number;
  communication?: number;
  timeliness?: number;
  maintenance?: number;
  fairness?: number;
  [key: string]: number | undefined;
}

/**
 * Represents a row in the `reviews` table
 */
export interface DbReview {
  id: string;
  agreement_id: string;
  reviewer_id: string;
  target_id: string;
  role: ReviewRole;
  rating: number;
  review_text: string;
  category_ratings: CategoryRatings;
  content_hash: string;
  reply_text: string | null;
  replied_at: Date | null;
  is_revoked: boolean;
  revocation_reason: string | null;
  revoked_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Review record joined with reviewer and target participant details
 */
export interface ReviewWithParties extends DbReview {
  reviewer_name: string;
  target_name: string;
  listing_title?: string;
}

/**
 * Canonical JSON payload used for deterministic RFC 8785 hashing
 */
export interface ReviewCanonicalPayload {
  agreementId: string;
  reviewerId: string;
  targetId: string;
  role: ReviewRole;
  rating: number;
  reviewText: string;
  categoryRatings: CategoryRatings;
}
