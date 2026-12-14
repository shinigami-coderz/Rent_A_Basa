/**
 * Rent_A_Basa - Unit Tests for Security Utilities
 * File: src/server/tests/tests.lib.security.test.ts
 *
 * Verifies password hashing (bcrypt 12 rounds), verification,
 * JWT access token creation/verification, and refresh token hashing.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../lib/lib.password";
import {
  signAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} from "../lib/lib.jwt";

describe("Password Security Library (lib.password.ts)", () => {
  it("should hash a plain password and verify successfully", async () => {
    const rawPassword = "StrongPassword123!";
    const hashedPassword = await hashPassword(rawPassword);

    assert.ok(hashedPassword);
    assert.notStrictEqual(hashedPassword, rawPassword);
    assert.ok(hashedPassword.startsWith("$2"));

    const isMatch = await verifyPassword(rawPassword, hashedPassword);
    assert.strictEqual(isMatch, true);
  });

  it("should reject an incorrect password", async () => {
    const rawPassword = "CorrectPassword123!";
    const wrongPassword = "WrongPassword999!";
    const hashedPassword = await hashPassword(rawPassword);

    const isMatch = await verifyPassword(wrongPassword, hashedPassword);
    assert.strictEqual(isMatch, false);
  });
});

describe("JWT & Refresh Token Library (lib.jwt.ts)", () => {
  it("should sign and verify access token correctly", async () => {
    const mockClaims = {
      userId: "123e4567-e89b-12d3-a456-426614174000",
      email: "test@example.com",
      role: "tenant" as const,
      walletAddress: "0x1111111111111111111111111111111111111111",
    };

    const token = await signAccessToken(mockClaims);
    assert.ok(token);
    assert.strictEqual(typeof token, "string");

    const decoded = await verifyAccessToken(token);
    assert.ok(decoded);
    assert.strictEqual(decoded?.userId, mockClaims.userId);
    assert.strictEqual(decoded?.email, mockClaims.email);
    assert.strictEqual(decoded?.role, mockClaims.role);
    assert.strictEqual(decoded?.walletAddress, mockClaims.walletAddress);
  });

  it("should generate cryptographically random refresh tokens and produce deterministic SHA-256 hashes", () => {
    const tokenObj1 = generateRefreshToken();
    const tokenObj2 = generateRefreshToken();

    assert.strictEqual(tokenObj1.rawToken.length, 80);
    assert.strictEqual(tokenObj2.rawToken.length, 80);
    assert.notStrictEqual(tokenObj1.rawToken, tokenObj2.rawToken);

    const hash1 = hashRefreshToken(tokenObj1.rawToken);
    const hash1Again = hashRefreshToken(tokenObj1.rawToken);

    assert.strictEqual(hash1, hash1Again);
    assert.strictEqual(hash1, tokenObj1.tokenHash);
    assert.strictEqual(hash1.length, 64);
  });
});
