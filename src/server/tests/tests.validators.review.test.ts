/**
 * Rent_A_Basa - Unit Tests for Review & Community Request Validators
 * File: src/server/tests/tests.validators.review.test.ts
 *
 * Verifies validation bounds for tenancy reviews, rights of reply,
 * community message payloads, and official building notices.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createReviewSchema,
  replyReviewSchema,
  revokeReviewSchema,
} from "../validators/validators.review";
import {
  createCommunitySchema,
  postCommunityMessageSchema,
  createCommunityNoticeSchema,
} from "../validators/validators.community";

describe("Review & Community Validators (validators.review.ts & validators.community.ts)", () => {
  it("should validate a completely valid tenancy review payload", () => {
    const validReview = {
      agreementId: "123e4567-e89b-42d3-a456-426614174000",
      rating: 5,
      reviewText: "Landlord was exceptionally cooperative and returned the deposit on move-out day.",
      categoryRatings: {
        cleanliness: 5,
        communication: 5,
        timeliness: 4,
        maintenance: 5,
      },
    };

    const parsed = createReviewSchema.parse(validReview);
    assert.strictEqual(parsed.rating, 5);
    assert.strictEqual(parsed.categoryRatings.cleanliness, 5);
  });

  it("should reject ratings outside the 1 to 5 bounds or fractional ratings", () => {
    const invalidZero = {
      agreementId: "123e4567-e89b-42d3-a456-426614174000",
      rating: 0,
      reviewText: "Terrible experience throughout the whole tenancy.",
    };

    assert.throws(() => createReviewSchema.parse(invalidZero), /between 1 and 5/);

    const invalidSix = {
      agreementId: "123e4567-e89b-42d3-a456-426614174000",
      rating: 6,
      reviewText: "Best landlord ever in the history of the world.",
    };

    assert.throws(() => createReviewSchema.parse(invalidSix), /between 1 and 5/);

    const invalidFractional = {
      agreementId: "123e4567-e89b-42d3-a456-426614174000",
      rating: 4.5,
      reviewText: "Pretty good landlord overall for the year.",
    };

    assert.throws(
      () => createReviewSchema.parse(invalidFractional),
      /must be an integer/
    );
  });

  it("should reject a review with commentary shorter than 10 characters", () => {
    const shortReview = {
      agreementId: "123e4567-e89b-42d3-a456-426614174000",
      rating: 4,
      reviewText: "Good",
    };

    assert.throws(
      () => createReviewSchema.parse(shortReview),
      /at least 10 characters/
    );
  });

  it("should validate a right of reply submission", () => {
    const reply = {
      replyText: "The repair was completed within 24 hours of notification.",
    };

    const parsed = replyReviewSchema.parse(reply);
    assert.strictEqual(parsed.replyText, reply.replyText);
  });

  it("should validate community creation payload", () => {
    const community = {
      name: "Green View Residency",
      address: "House 14, Road 7, Block C, Banani",
      area: "Banani",
    };

    const parsed = createCommunitySchema.parse(community);
    assert.strictEqual(parsed.name, community.name);
    assert.strictEqual(parsed.area, "Banani");
  });

  it("should validate a community message and reject empty messages", () => {
    const message = {
      body: "Generator maintenance scheduled for tomorrow morning 10 AM.",
    };

    const parsed = postCommunityMessageSchema.parse(message);
    assert.strictEqual(parsed.body, message.body);

    assert.throws(
      () => postCommunityMessageSchema.parse({ body: "" }),
      /cannot be empty/
    );
  });

  it("should validate official building notice with category and pinned state", () => {
    const notice = {
      category: "urgent" as const,
      title: "Water Supply Interruption",
      body: "WASA water pipeline maintenance from 2 PM to 6 PM on Saturday.",
      pinned: true,
    };

    const parsed = createCommunityNoticeSchema.parse(notice);
    assert.strictEqual(parsed.category, "urgent");
    assert.strictEqual(parsed.pinned, true);
  });
});
