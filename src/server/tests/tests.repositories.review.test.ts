/**
 * Rent_A_Basa - Unit Tests for Review & Community Repositories
 * File: src/server/tests/tests.repositories.review.test.ts
 *
 * Verifies repository exports and function contract interfaces.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createReview,
  findReviewById,
  findReviewByAgreementAndReviewer,
  findReviewsForTarget,
  recordReviewReply,
  revokeReview,
} from "../db/repositories/repositories.review";
import {
  createCommunity,
  findCommunityById,
  listCommunities,
  findCommunityMember,
  addCommunityMember,
  findChannelsForCommunity,
  findChannelById,
  createMessage,
  findMessagesForChannel,
  softDeleteMessage,
  createNotice,
  findNoticesForCommunity,
} from "../db/repositories/repositories.community";

describe("Review & Community Repositories (repositories.review.ts & repositories.community.ts)", () => {
  it("should export all required review repository functions", () => {
    assert.strictEqual(typeof createReview, "function");
    assert.strictEqual(typeof findReviewById, "function");
    assert.strictEqual(typeof findReviewByAgreementAndReviewer, "function");
    assert.strictEqual(typeof findReviewsForTarget, "function");
    assert.strictEqual(typeof recordReviewReply, "function");
    assert.strictEqual(typeof revokeReview, "function");
  });

  it("should export all required community repository functions", () => {
    assert.strictEqual(typeof createCommunity, "function");
    assert.strictEqual(typeof findCommunityById, "function");
    assert.strictEqual(typeof listCommunities, "function");
    assert.strictEqual(typeof findCommunityMember, "function");
    assert.strictEqual(typeof addCommunityMember, "function");
    assert.strictEqual(typeof findChannelsForCommunity, "function");
    assert.strictEqual(typeof findChannelById, "function");
    assert.strictEqual(typeof createMessage, "function");
    assert.strictEqual(typeof findMessagesForChannel, "function");
    assert.strictEqual(typeof softDeleteMessage, "function");
    assert.strictEqual(typeof createNotice, "function");
    assert.strictEqual(typeof findNoticesForCommunity, "function");
  });
});
