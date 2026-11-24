/**
 * Rent_A_Basa - Tenancy Review Domain Services & Integrity Computation
 * File: src/server/services/services.review.ts
 *
 * Description:
 *   Domain service coordinating concluded tenancy reviews, bilateral evaluation,
 *   sub-category ratings, Right of Reply, canonical RFC 8785 on-chain hash anchors,
 *   and administrative compliance moderation.
 *
 * Rules:
 *   - Decision D22 (Off-chain text with on-chain hash anchor + 1-5 integer rating).
 *   - Decision D23 (Strict tenancy link: only completed or terminated tenancies can be reviewed).
 *   - Decision D24 (Right of reply and administrative moderation/revocation).
 *
 * Follows naming convention: foldername.filename.extension
 */

import crypto from "crypto";
import {
  createReview,
  findReviewById,
  findReviewByAgreementAndReviewer,
  findReviewsForTarget,
  recordReviewReply,
  revokeReview,
} from "../db/repositories/repositories.review";
import { findAgreementById } from "../db/repositories/repositories.agreement";
import { recordAuditLog, findUserById } from "../db/repositories/repositories.user";
import { canonicalizeJson } from "../lib/lib.canonical-json";
import {
  CreateReviewInput,
  createReviewSchema,
  ReplyReviewInput,
  replyReviewSchema,
  RevokeReviewInput,
  revokeReviewSchema,
} from "../validators/validators.review";
import {
  DbReview,
  ReviewWithParties,
  ReviewCanonicalPayload,
} from "../types/types.review";

/**
 * Computes deterministic RFC 8785 canonical hash of review contents.
 * Produces an EVM-compatible 0x-prefixed 66-character bytes32 hex string.
 *
 * @param payload - Structured review parameters
 * @returns { canonicalJson: string, bytes32Hash: string }
 */
export function hashReviewContent(payload: ReviewCanonicalPayload): {
  canonicalJson: string;
  bytes32Hash: string;
} {
  const canonicalJson = canonicalizeJson(payload);
  const sha256 = crypto
    .createHash("sha256")
    .update(canonicalJson, "utf8")
    .digest("hex");

  return {
    canonicalJson,
    bytes32Hash: `0x${sha256}`,
  };
}

/**
 * Submits an evaluation for a concluded tenancy.
 *
 * @param userId - Requesting user UUID (must be landlord or tenant)
 * @param input - Review ratings and commentary
 * @param auditContext - IP and user agent for audit logging
 * @returns The created DbReview row
 */
export async function submitTenancyReview(
  userId: string,
  input: CreateReviewInput,
  auditContext?: { ipAddress?: string; userAgent?: string }
): Promise<DbReview> {
  const validated = createReviewSchema.parse(input);

  const agreement = await findAgreementById(validated.agreementId);
  if (!agreement) {
    throw new Error(`Agreement with ID '${validated.agreementId}' not found`);
  }

  // Strict Tenancy Gate (Decision D23): Tenancy must be completed or terminated
  if (agreement.status !== "completed" && agreement.status !== "terminated") {
    throw new Error(
      `Cannot review an ongoing or unfinalized tenancy (Agreement status: ${agreement.status}). Only completed or terminated agreements can be reviewed.`
    );
  }

  const isLandlord = userId === agreement.landlord_id;
  const isTenant = userId === agreement.tenant_id;

  if (!isLandlord && !isTenant) {
    throw new Error("Unauthorized: Only tenancy participants can review this agreement");
  }

  const targetId = isLandlord ? agreement.tenant_id : agreement.landlord_id;
  const role = isLandlord ? "landlord_to_tenant" : "tenant_to_landlord";

  // Prevent duplicate review per party per tenancy
  const existing = await findReviewByAgreementAndReviewer(
    validated.agreementId,
    userId
  );
  if (existing) {
    throw new Error("You have already submitted a review for this tenancy");
  }

  // Compute canonical RFC 8785 hash anchor
  const canonicalPayload: ReviewCanonicalPayload = {
    agreementId: validated.agreementId,
    reviewerId: userId,
    targetId,
    role,
    rating: validated.rating,
    reviewText: validated.reviewText,
    categoryRatings: validated.categoryRatings || {},
  };

  const { bytes32Hash } = hashReviewContent(canonicalPayload);

  const review = await createReview({
    agreementId: validated.agreementId,
    reviewerId: userId,
    targetId,
    role,
    rating: validated.rating,
    reviewText: validated.reviewText,
    categoryRatings: validated.categoryRatings || {},
    contentHash: bytes32Hash,
  });

  // Record audit log
  await recordAuditLog({
    userId,
    action: "REVIEW_SUBMITTED",
    entityType: "review",
    entityId: review.id,
    payload: {
      agreementId: validated.agreementId,
      targetId,
      rating: validated.rating,
      contentHash: bytes32Hash,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return review;
}

/**
 * Submits an official Right of Reply on a review by the evaluated counterparty.
 *
 * @param userId - Caller UUID (must be the target of the review)
 * @param reviewId - Review UUID
 * @param input - Right of reply commentary
 * @param auditContext - IP for audit logging
 * @returns Updated DbReview
 */
export async function submitRightOfReply(
  userId: string,
  reviewId: string,
  input: ReplyReviewInput,
  auditContext?: { ipAddress?: string }
): Promise<DbReview> {
  const validated = replyReviewSchema.parse(input);

  const review = await findReviewById(reviewId);
  if (!review) {
    throw new Error(`Review with ID '${reviewId}' not found`);
  }

  if (userId !== review.target_id) {
    throw new Error("Unauthorized: Only the evaluated party can submit a Right of Reply");
  }

  if (review.reply_text) {
    throw new Error("A Right of Reply has already been submitted for this review");
  }

  const updated = await recordReviewReply(reviewId, validated.replyText);
  if (!updated) {
    throw new Error("Failed to record Right of Reply");
  }

  // Record audit log
  await recordAuditLog({
    userId,
    action: "REVIEW_REPLY_SUBMITTED",
    entityType: "review",
    entityId: reviewId,
    payload: {
      targetId: userId,
      agreementId: review.agreement_id,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return updated;
}

/**
 * Administratively revokes a defamatory or abusive review.
 *
 * @param adminUserId - Requesting administrator UUID
 * @param reviewId - Review UUID
 * @param input - Revocation justification
 * @param auditContext - IP for audit logging
 * @returns Updated DbReview
 */
export async function moderateRevokeReview(
  adminUserId: string,
  reviewId: string,
  input: RevokeReviewInput,
  auditContext?: { ipAddress?: string }
): Promise<DbReview> {
  const validated = revokeReviewSchema.parse(input);

  const admin = await findUserById(adminUserId);
  if (!admin || admin.role !== "admin") {
    throw new Error("Unauthorized: Only platform administrators can revoke reviews");
  }

  const review = await findReviewById(reviewId);
  if (!review) {
    throw new Error(`Review with ID '${reviewId}' not found`);
  }

  const updated = await revokeReview(reviewId, validated.reason);
  if (!updated) {
    throw new Error("Failed to revoke review");
  }

  // Record audit log
  await recordAuditLog({
    userId: adminUserId,
    action: "REVIEW_REVOKED",
    entityType: "review",
    entityId: reviewId,
    payload: {
      reason: validated.reason,
      reviewerId: review.reviewer_id,
      targetId: review.target_id,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return updated;
}

/**
 * Retrieves reviews for a user with aggregated trust score metrics.
 *
 * @param targetId - Target user UUID
 * @param options - Pagination options
 * @returns Aggregated reviews and rating averages
 */
export async function getReviewsForUser(
  targetId: string,
  options?: { limit?: number; offset?: number }
): Promise<{
  targetId: string;
  totalReviews: number;
  averageRating: number;
  categoryAverages: Record<string, number>;
  reviews: ReviewWithParties[];
}> {
  const reviews = await findReviewsForTarget(targetId, options);

  if (reviews.length === 0) {
    return {
      targetId,
      totalReviews: 0,
      averageRating: 0,
      categoryAverages: {},
      reviews: [],
    };
  }

  const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
  const averageRating = parseFloat((totalRating / reviews.length).toFixed(2));

  // Compute category averages
  const categorySums: Record<string, { total: number; count: number }> = {};

  for (const rev of reviews) {
    const cats = rev.category_ratings || {};
    for (const [cat, score] of Object.entries(cats)) {
      if (typeof score === "number") {
        if (!categorySums[cat]) {
          categorySums[cat] = { total: 0, count: 0 };
        }
        categorySums[cat].total += score;
        categorySums[cat].count += 1;
      }
    }
  }

  const categoryAverages: Record<string, number> = {};
  for (const [cat, data] of Object.entries(categorySums)) {
    categoryAverages[cat] = parseFloat((data.total / data.count).toFixed(2));
  }

  return {
    targetId,
    totalReviews: reviews.length,
    averageRating,
    categoryAverages,
    reviews,
  };
}
