/**
 * Rent_A_Basa - Tenancy Review Database Repository
 * File: src/server/db/repositories/repositories.review.ts
 *
 * Description:
 *   Data access layer for concluded tenancy reviews, ratings, Right of Reply,
 *   and administrative compliance moderation.
 *
 * Complies with:
 *   - Hard Rule 1 (No money movement: review/reputation only)
 *   - Decision D22 (Off-chain text with on-chain hash anchor)
 *   - Decision D23 (Strict tenancy link)
 *   - Decision D24 (Right of reply and administrative moderation)
 *
 * Follows naming convention: foldername.filename.extension
 */

import { query } from "../db.client";
import {
  DbReview,
  ReviewWithParties,
  ReviewRole,
  CategoryRatings,
} from "../../types/types.review";

/**
 * Creates a new tenancy review row.
 *
 * @param data - Review parameters
 * @returns The newly created DbReview row
 */
export async function createReview(data: {
  agreementId: string;
  reviewerId: string;
  targetId: string;
  role: ReviewRole;
  rating: number;
  reviewText: string;
  categoryRatings: CategoryRatings;
  contentHash: string;
}): Promise<DbReview> {
  const sql = `
    INSERT INTO reviews (
      agreement_id, reviewer_id, target_id, role,
      rating, review_text, category_ratings, content_hash
    ) VALUES (
      $1, $2, $3, $4,
      $5, $6, $7, $8
    )
    RETURNING *;
  `;

  const values = [
    data.agreementId,
    data.reviewerId,
    data.targetId,
    data.role,
    data.rating,
    data.reviewText,
    JSON.stringify(data.categoryRatings || {}),
    data.contentHash,
  ];

  const result = await query<DbReview>(sql, values);
  return result.rows[0];
}

/**
 * Retrieves a review by its primary key UUID with party metadata.
 *
 * @param reviewId - Review UUID
 * @returns ReviewWithParties or null if not found
 */
export async function findReviewById(
  reviewId: string
): Promise<ReviewWithParties | null> {
  const sql = `
    SELECT 
      r.*,
      rev.name as reviewer_name,
      tgt.name as target_name,
      l.title as listing_title
    FROM reviews r
    JOIN users rev ON r.reviewer_id = rev.id
    JOIN users tgt ON r.target_id = tgt.id
    JOIN agreements a ON r.agreement_id = a.id
    LEFT JOIN listings l ON a.property_id = l.id
    WHERE r.id = $1
    LIMIT 1;
  `;

  const result = await query<ReviewWithParties>(sql, [reviewId]);
  return result.rows[0] || null;
}

/**
 * Checks if a reviewer has already reviewed an agreement.
 *
 * @param agreementId - Agreement UUID
 * @param reviewerId - Reviewer user UUID
 * @returns ReviewWithParties or null
 */
export async function findReviewByAgreementAndReviewer(
  agreementId: string,
  reviewerId: string
): Promise<ReviewWithParties | null> {
  const sql = `
    SELECT 
      r.*,
      rev.name as reviewer_name,
      tgt.name as target_name,
      l.title as listing_title
    FROM reviews r
    JOIN users rev ON r.reviewer_id = rev.id
    JOIN users tgt ON r.target_id = tgt.id
    JOIN agreements a ON r.agreement_id = a.id
    LEFT JOIN listings l ON a.property_id = l.id
    WHERE r.agreement_id = $1 AND r.reviewer_id = $2
    LIMIT 1;
  `;

  const result = await query<ReviewWithParties>(sql, [agreementId, reviewerId]);
  return result.rows[0] || null;
}

/**
 * Lists all active (non-revoked) reviews for a target user (landlord or tenant).
 *
 * @param targetId - Target user UUID
 * @param options - Pagination options
 * @returns Array of ReviewWithParties
 */
export async function findReviewsForTarget(
  targetId: string,
  options?: { limit?: number; offset?: number }
): Promise<ReviewWithParties[]> {
  const limit = Math.min(Math.max(options?.limit || 20, 1), 100);
  const offset = Math.max(options?.offset || 0, 0);

  const sql = `
    SELECT 
      r.*,
      rev.name as reviewer_name,
      tgt.name as target_name,
      l.title as listing_title
    FROM reviews r
    JOIN users rev ON r.reviewer_id = rev.id
    JOIN users tgt ON r.target_id = tgt.id
    JOIN agreements a ON r.agreement_id = a.id
    LEFT JOIN listings l ON a.property_id = l.id
    WHERE r.target_id = $1 AND r.is_revoked = FALSE
    ORDER BY r.created_at DESC
    LIMIT $2 OFFSET $3;
  `;

  const result = await query<ReviewWithParties>(sql, [targetId, limit, offset]);
  return result.rows;
}

/**
 * Records a Right of Reply on a review by the evaluated target party.
 *
 * @param reviewId - Review UUID
 * @param replyText - Right of reply commentary
 * @returns Updated DbReview or null
 */
export async function recordReviewReply(
  reviewId: string,
  replyText: string
): Promise<DbReview | null> {
  const sql = `
    UPDATE reviews
    SET 
      reply_text = $1,
      replied_at = NOW(),
      updated_at = NOW()
    WHERE id = $2 AND reply_text IS NULL
    RETURNING *;
  `;

  const result = await query<DbReview>(sql, [replyText, reviewId]);
  return result.rows[0] || null;
}

/**
 * Revokes a defamatory or abusive review (Administrative compliance).
 *
 * @param reviewId - Review UUID
 * @param reason - Reason for administrative revocation
 * @returns Updated DbReview or null
 */
export async function revokeReview(
  reviewId: string,
  reason: string
): Promise<DbReview | null> {
  const sql = `
    UPDATE reviews
    SET 
      is_revoked = TRUE,
      revocation_reason = $1,
      revoked_at = NOW(),
      updated_at = NOW()
    WHERE id = $2
    RETURNING *;
  `;

  const result = await query<DbReview>(sql, [reason, reviewId]);
  return result.rows[0] || null;
}
