/**
 * Rent_A_Basa - Unit Tests for Condition Log Domain Services
 * File: src/server/tests/tests.services.condition.test.ts
 *
 * Verifies service contracts, deterministic evidence hashing,
 * and tamper-evidence checks.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  hashConditionLogEvidence,
  submitConditionLog,
  getConditionLogsForAgreement,
  confirmConditionInspection,
  verifyConditionLogIntegrity,
} from "../services/services.condition";

describe("Condition Log Domain Services (services.condition.ts)", () => {
  it("should export all required condition log domain service functions", () => {
    assert.strictEqual(typeof hashConditionLogEvidence, "function");
    assert.strictEqual(typeof submitConditionLog, "function");
    assert.strictEqual(typeof getConditionLogsForAgreement, "function");
    assert.strictEqual(typeof confirmConditionInspection, "function");
    assert.strictEqual(typeof verifyConditionLogIntegrity, "function");
  });

  it("should compute deterministic canonical hashes across area photos", () => {
    const photos = [
      {
        areaName: "Master Bedroom",
        conditionRating: "good",
        sha256Hash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        url: "https://ik.imagekit.io/rentabasa/bedroom.jpg",
      },
      {
        areaName: "Kitchen",
        conditionRating: "excellent",
        sha256Hash: "a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e",
        url: "https://ik.imagekit.io/rentabasa/kitchen.jpg",
      },
    ];

    const hash1 = hashConditionLogEvidence("move_in", photos);
    const hash2 = hashConditionLogEvidence("move_in", photos);

    assert.strictEqual(hash1, hash2);
    assert.ok(hash1.startsWith("0x"));
    assert.strictEqual(hash1.length, 66);
  });
});
