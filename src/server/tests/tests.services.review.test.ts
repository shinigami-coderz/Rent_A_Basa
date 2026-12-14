/**
 * Rent_A_Basa - Unit Tests for Review & Community Domain Services
 * File: src/server/tests/tests.services.review.test.ts
 *
 * Verifies canonical review hash determinism and service interface contracts.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  hashReviewContent,
  submitTenancyReview,
  submitRightOfReply,
  moderateRevokeReview,
  getReviewsForUser,
} from "../services/services.review";
import {
  createResidentialCommunity,
  joinCommunity,
  sendChannelMessage,
  getChannelMessages,
  deleteChannelMessage,
  publishNotice,
  getCommunityNotices,
  getCommunityOverview,
  discoverCommunities,
} from "../services/services.community";
import { ReviewCanonicalPayload } from "../types/types.review";

describe("Review & Community Services (services.review.ts & services.community.ts)", () => {
  it("should export all required review and community domain service functions", () => {
    assert.strictEqual(typeof submitTenancyReview, "function");
    assert.strictEqual(typeof submitRightOfReply, "function");
    assert.strictEqual(typeof moderateRevokeReview, "function");
    assert.strictEqual(typeof getReviewsForUser, "function");

    assert.strictEqual(typeof createResidentialCommunity, "function");
    assert.strictEqual(typeof joinCommunity, "function");
    assert.strictEqual(typeof sendChannelMessage, "function");
    assert.strictEqual(typeof getChannelMessages, "function");
    assert.strictEqual(typeof deleteChannelMessage, "function");
    assert.strictEqual(typeof publishNotice, "function");
    assert.strictEqual(typeof getCommunityNotices, "function");
    assert.strictEqual(typeof getCommunityOverview, "function");
    assert.strictEqual(typeof discoverCommunities, "function");
  });

  it("should generate deterministic canonical bytes32 hash for tenancy reviews", () => {
    const payload1: ReviewCanonicalPayload = {
      agreementId: "123e4567-e89b-42d3-a456-426614174000",
      reviewerId: "223e4567-e89b-42d3-a456-426614174001",
      targetId: "323e4567-e89b-42d3-a456-426614174002",
      role: "tenant_to_landlord",
      rating: 5,
      reviewText: "Landlord returned deposit promptly without arbitrary deductions.",
      categoryRatings: {
        cleanliness: 5,
        communication: 5,
        timeliness: 5,
        maintenance: 4,
      },
    };

    // Construct equivalent payload with shuffled key insertion order
    const payload2: ReviewCanonicalPayload = {
      rating: 5,
      role: "tenant_to_landlord",
      reviewText: "Landlord returned deposit promptly without arbitrary deductions.",
      targetId: "323e4567-e89b-42d3-a456-426614174002",
      reviewerId: "223e4567-e89b-42d3-a456-426614174001",
      categoryRatings: {
        maintenance: 4,
        timeliness: 5,
        communication: 5,
        cleanliness: 5,
      },
      agreementId: "123e4567-e89b-42d3-a456-426614174000",
    };

    const res1 = hashReviewContent(payload1);
    const res2 = hashReviewContent(payload2);

    assert.strictEqual(res1.bytes32Hash, res2.bytes32Hash);
    assert.strictEqual(res1.bytes32Hash.length, 66);
    assert.ok(res1.bytes32Hash.startsWith("0x"));
  });

  it("should produce a different hash when ratings or commentary change", () => {
    const basePayload: ReviewCanonicalPayload = {
      agreementId: "123e4567-e89b-42d3-a456-426614174000",
      reviewerId: "223e4567-e89b-42d3-a456-426614174001",
      targetId: "323e4567-e89b-42d3-a456-426614174002",
      role: "tenant_to_landlord",
      rating: 5,
      reviewText: "Landlord returned deposit promptly without arbitrary deductions.",
      categoryRatings: { communication: 5 },
    };

    const modifiedPayload: ReviewCanonicalPayload = {
      ...basePayload,
      rating: 4,
    };

    const hash1 = hashReviewContent(basePayload).bytes32Hash;
    const hash2 = hashReviewContent(modifiedPayload).bytes32Hash;

    assert.notStrictEqual(hash1, hash2);
  });
});
