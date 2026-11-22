/**
 * Rent_A_Basa - Unit Tests for Canonical JSON & Cryptographic Hasher
 * File: src/server/tests/tests.lib.hasher.test.ts
 *
 * Verifies RFC 8785 deterministic sorting, whitespace elimination,
 * SHA-256 hashing, and bytes32 format compatibility.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { canonicalizeJson } from "../lib/lib.canonical-json";
import { hashSha256, hashAgreementTerms } from "../lib/lib.hasher";

describe("RFC 8785 Canonical JSON (lib.canonical-json.ts)", () => {
  it("should sort object keys in lexicographical order regardless of insertion order", () => {
    const objA = {
      monthlyRentBdt: 25000,
      area: "Dhanmondi",
      depositBdt: 50000,
    };

    const objB = {
      depositBdt: 50000,
      monthlyRentBdt: 25000,
      area: "Dhanmondi",
    };

    const canonicalA = canonicalizeJson(objA);
    const canonicalB = canonicalizeJson(objB);

    assert.strictEqual(canonicalA, canonicalB);
    assert.strictEqual(
      canonicalA,
      '{"area":"Dhanmondi","depositBdt":50000,"monthlyRentBdt":25000}'
    );
  });

  it("should handle nested objects and arrays deterministically", () => {
    const nestedA = {
      z: 1,
      a: { y: 2, x: 1 },
      list: [{ b: 2, a: 1 }, "item"],
    };

    const nestedB = {
      list: [{ a: 1, b: 2 }, "item"],
      a: { x: 1, y: 2 },
      z: 1,
    };

    assert.strictEqual(canonicalizeJson(nestedA), canonicalizeJson(nestedB));
    assert.strictEqual(
      canonicalizeJson(nestedA),
      '{"a":{"x":1,"y":2},"list":[{"a":1,"b":2},"item"],"z":1}'
    );
  });

  it("should omit undefined object values while preserving nulls", () => {
    const obj = {
      valid: "yes",
      ignored: undefined,
      nullable: null,
    };

    assert.strictEqual(canonicalizeJson(obj), '{"nullable":null,"valid":"yes"}');
  });
});

describe("Cryptographic Hasher (lib.hasher.ts)", () => {
  it("should generate identical SHA-256 hashes for equivalent objects with shuffled keys", () => {
    const terms1 = {
      templateType: "FixedTermTenancy",
      rentDueDay: 5,
      monthlyRentBdt: 20000,
      noticePeriodDays: 60,
    };

    const terms2 = {
      noticePeriodDays: 60,
      monthlyRentBdt: 20000,
      templateType: "FixedTermTenancy",
      rentDueDay: 5,
    };

    const hash1 = hashSha256(terms1);
    const hash2 = hashSha256(terms2);

    assert.strictEqual(hash1, hash2);
    assert.strictEqual(hash1.length, 64);
  });

  it("should compute bytes32 formatted hash starting with 0x and length 66", () => {
    const terms = {
      agreementId: "123e4567-e89b-12d3-a456-426614174000",
      monthlyRentBdt: 30000,
    };

    const result = hashAgreementTerms(terms);

    assert.ok(result.canonicalJson);
    assert.ok(result.sha256Hash);
    assert.ok(result.bytes32Hash.startsWith("0x"));
    assert.strictEqual(result.bytes32Hash.length, 66);
    assert.strictEqual(result.bytes32Hash, `0x${result.sha256Hash}`);
  });
});
