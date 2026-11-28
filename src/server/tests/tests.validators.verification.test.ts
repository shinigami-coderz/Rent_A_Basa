/**
 * Rent_A_Basa - Unit Tests for Verification Validators
 * File: src/server/tests/tests.validators.verification.test.ts
 *
 * Verifies Zod schemas for email and NID verification:
 *   - verifyEmailSchema
 *   - resendVerificationSchema
 *   - verifyNidSchema
 *   - reviewVerificationSchema
 *
 * Follows naming convention: foldername.filename.extension
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  verifyEmailSchema,
  resendVerificationSchema,
  verifyNidSchema,
  reviewVerificationSchema,
} from "../validators/validators.auth";

describe("Verification Request Validators (validators.auth.ts)", () => {
  describe("verifyEmailSchema", () => {
    it("should accept a valid verification token", () => {
      const result = verifyEmailSchema.safeParse({ token: "abcdef1234567890abcdef1234567890" });
      assert.strictEqual(result.success, true);
    });

    it("should accept a valid 6-digit code with email", () => {
      const result = verifyEmailSchema.safeParse({ code: "489201", email: "user@example.com" });
      assert.strictEqual(result.success, true);
    });

    it("should reject an empty token or code", () => {
      const result = verifyEmailSchema.safeParse({ token: "   " });
      assert.strictEqual(result.success, false);
    });

    it("should reject wildcard SQL pattern characters and missing email on 6-digit codes", () => {
      assert.strictEqual(verifyEmailSchema.safeParse({ token: "%:%" }).success, false);
      assert.strictEqual(verifyEmailSchema.safeParse({ code: "______" }).success, false);
      assert.strictEqual(verifyEmailSchema.safeParse({ code: "489201" }).success, false);
    });
  });

  describe("resendVerificationSchema", () => {
    it("should accept a valid email address and normalize it", () => {
      const result = resendVerificationSchema.safeParse({ email: "Test.User@Example.Com " });
      assert.strictEqual(result.success, true);
      if (result.success) {
        assert.strictEqual(result.data.email, "test.user@example.com");
      }
    });

    it("should reject invalid email formats", () => {
      const result = resendVerificationSchema.safeParse({ email: "not-an-email" });
      assert.strictEqual(result.success, false);
    });
  });

  describe("verifyNidSchema", () => {
    const validNidData = {
      nidNumber: "1994123456789",
      fullName: "Shahriar Alif",
      dateOfBirth: "1994-05-15",
      nidFrontPhotoUrl: "https://ik.imagekit.io/rentabasa/nid_front.jpg",
      nidBackPhotoUrl: "https://ik.imagekit.io/rentabasa/nid_back.jpg",
    };

    it("should accept valid 10-digit, 13-digit, and 17-digit NID submissions", () => {
      assert.strictEqual(verifyNidSchema.safeParse({ ...validNidData, nidNumber: "1234567890" }).success, true);
      assert.strictEqual(verifyNidSchema.safeParse(validNidData).success, true);
      assert.strictEqual(verifyNidSchema.safeParse({ ...validNidData, nidNumber: "19941234567890123" }).success, true);
    });

    it("should reject non-numeric NID numbers", () => {
      const result = verifyNidSchema.safeParse({ ...validNidData, nidNumber: "1994123ABCD89" });
      assert.strictEqual(result.success, false);
    });

    it("should reject invalid date of birth format", () => {
      const result = verifyNidSchema.safeParse({ ...validNidData, dateOfBirth: "15-05-1994" });
      assert.strictEqual(result.success, false);
    });

    it("should reject invalid photo URLs", () => {
      const result = verifyNidSchema.safeParse({ ...validNidData, nidFrontPhotoUrl: "not-a-url" });
      assert.strictEqual(result.success, false);
    });
  });

  describe("reviewVerificationSchema", () => {
    it("should accept valid approval without rejection reason", () => {
      const result = reviewVerificationSchema.safeParse({
        action: "approve",
        adminNotes: "Documents verified against NID guidelines",
      });
      assert.strictEqual(result.success, true);
    });

    it("should accept valid rejection with rejection reason", () => {
      const result = reviewVerificationSchema.safeParse({
        action: "reject",
        rejectionReason: "NID front photo is blurry and illegible",
        adminNotes: "Requested re-upload with clear lighting",
      });
      assert.strictEqual(result.success, true);
    });

    it("should reject rejection action without rejectionReason", () => {
      const result = reviewVerificationSchema.safeParse({
        action: "reject",
        adminNotes: "Rejected",
      });
      assert.strictEqual(result.success, false);
      if (!result.success) {
        assert.ok(result.error.issues.some((issue) => issue.path.includes("rejectionReason")));
      }
    });
  });
});
