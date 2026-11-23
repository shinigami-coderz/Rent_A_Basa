/**
 * Rent_A_Basa - Unit Tests for Condition Log Validators & Domain Types
 * File: src/server/tests/tests.validators.condition.test.ts
 *
 * Verifies validation schemas for move-in and move-out condition logs,
 * area ratings, photo array constraints, and SHA-256 hash regex checks.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createConditionLogSchema,
  conditionPhotoInputSchema,
} from "../validators/validators.condition";

describe("Condition Log Validators (validators.condition.ts)", () => {
  const validPhotoItem = {
    areaName: "Master Bedroom",
    conditionRating: "good" as const,
    notes: "Minor paint scuffs on north wall, all electrical outlets working.",
    imagekitFileId: "ik_condition_photo_001",
    url: "https://ik.imagekit.io/rentabasa/bedroom.jpg",
    thumbnailUrl: "https://ik.imagekit.io/rentabasa/tr:w-300/bedroom.jpg",
    sha256Hash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    sortOrder: 0,
  };

  it("should validate a correct condition photo evidence item", () => {
    const result = conditionPhotoInputSchema.safeParse(validPhotoItem);
    assert.strictEqual(result.success, true);
  });

  it("should reject an invalid SHA-256 hash format", () => {
    const invalidHash = {
      ...validPhotoItem,
      sha256Hash: "not-a-valid-64-character-hex-hash",
    };
    const result = conditionPhotoInputSchema.safeParse(invalidHash);
    assert.strictEqual(result.success, false);
    if (!result.success) {
      assert.ok(result.error.flatten().fieldErrors.sha256Hash);
    }
  });

  it("should validate a complete createConditionLog payload", () => {
    const logPayload = {
      kind: "move_in" as const,
      overallNotes: "Move-in inspection conducted jointly on tenancy start date.",
      photos: [validPhotoItem],
    };
    const result = createConditionLogSchema.safeParse(logPayload);
    assert.strictEqual(result.success, true);
  });

  it("should reject a condition log without any photos", () => {
    const emptyLogPayload = {
      kind: "move_in" as const,
      overallNotes: "No photos taken",
      photos: [], // Empty array
    };
    const result = createConditionLogSchema.safeParse(emptyLogPayload);
    assert.strictEqual(result.success, false);
    if (!result.success) {
      assert.ok(result.error.flatten().fieldErrors.photos);
    }
  });
});
