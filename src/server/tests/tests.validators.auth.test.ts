/**
 * Rent_A_Basa - Unit Tests for Authentication Request Validators
 * File: src/server/tests/tests.validators.auth.test.ts
 *
 * Verifies Zod schemas for signup, login, and refresh token payloads,
 * including mandatory legal disclaimer acceptance and Bangladeshi phone formats.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  signupSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/validators.auth";

describe("Authentication Request Validators (validators.auth.ts)", () => {
  const validSignupData = {
    name: "Tariqul Islam",
    email: "tariqul@example.com",
    phone: "+8801712345678",
    password: "Password123",
    role: "tenant" as const,
    disclaimerAccepted: true as const,
  };

  it("should validate a completely valid signup payload", () => {
    const result = signupSchema.safeParse(validSignupData);
    assert.strictEqual(result.success, true);
  });

  it("should reject signup when disclaimerAccepted is false (Hard Rule 11)", () => {
    const invalidData = {
      ...validSignupData,
      disclaimerAccepted: false,
    };
    const result = signupSchema.safeParse(invalidData);
    assert.strictEqual(result.success, false);
    if (!result.success) {
      assert.ok(result.error.flatten().fieldErrors.disclaimerAccepted);
    }
  });

  it("should reject signup with an invalid Bangladeshi phone number", () => {
    const invalidPhoneData = {
      ...validSignupData,
      phone: "12345678", // Not a valid BD mobile number
    };
    const result = signupSchema.safeParse(invalidPhoneData);
    assert.strictEqual(result.success, false);
    if (!result.success) {
      assert.ok(result.error.flatten().fieldErrors.phone);
    }
  });

  it("should reject signup with weak passwords", () => {
    const weakPasswordData = {
      ...validSignupData,
      password: "weak", // Under 8 characters, no uppercase, no numbers
    };
    const result = signupSchema.safeParse(weakPasswordData);
    assert.strictEqual(result.success, false);
  });

  it("should validate valid login credentials", () => {
    const result = loginSchema.safeParse({
      email: "tariqul@example.com",
      password: "Password123",
    });
    assert.strictEqual(result.success, true);
  });

  it("should validate valid refresh token payload", () => {
    const result = refreshTokenSchema.safeParse({
      refreshToken: "a".repeat(64),
    });
    assert.strictEqual(result.success, true);
  });

  it("should normalize email in forgotPasswordSchema", () => {
    const result = forgotPasswordSchema.safeParse({
      email: "  Tariqul.Islam@Example.COM ",
    });
    assert.strictEqual(result.success, true);
    if (result.success) {
      assert.strictEqual(result.data.email, "tariqul.islam@example.com");
    }
  });

  it("should validate resetPasswordSchema with 6-digit code and strong password", () => {
    const result = resetPasswordSchema.safeParse({
      code: "482910",
      email: "tariqul@example.com",
      newPassword: "NewPassword123",
    });
    assert.strictEqual(result.success, true);
  });

  it("should reject weak password in resetPasswordSchema", () => {
    const result = resetPasswordSchema.safeParse({
      token: "abc123def456",
      newPassword: "weak",
    });
    assert.strictEqual(result.success, false);
  });
});
