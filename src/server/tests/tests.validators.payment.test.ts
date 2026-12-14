/**
 * Rent_A_Basa - Unit Tests for Payment Validators & Domain Types
 * File: src/server/tests/tests.validators.payment.test.ts
 *
 * Verifies validation rules for recording off-chain rent payments,
 * receipt URL formats, payment methods, and dispute reasons.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  recordPaymentInputSchema,
  disputePaymentInputSchema,
} from "../validators/validators.payment";

describe("Payment Validators (validators.payment.ts)", () => {
  it("should validate a correct payment recording payload", () => {
    const validPayment = {
      paymentMethod: "bkash" as const,
      transactionReference: "9J4K2L8X1",
      receiptFileUrl: "https://ik.imagekit.io/rentabasa/bkash_sms.png",
      notes: "Paid on time via bKash personal send money.",
      paidAt: "2026-11-22T17:00:00.000Z",
    };

    const result = recordPaymentInputSchema.safeParse(validPayment);
    assert.strictEqual(result.success, true);
  });

  it("should reject an invalid payment method", () => {
    const invalidMethod = {
      paymentMethod: "crypto_usdt", // Forbidden by Hard Rule 1
    };

    const result = recordPaymentInputSchema.safeParse(invalidMethod);
    assert.strictEqual(result.success, false);
    if (!result.success) {
      assert.ok(result.error.flatten().fieldErrors.paymentMethod);
    }
  });

  it("should reject invalid receipt URLs", () => {
    const invalidUrl = {
      paymentMethod: "bank_transfer" as const,
      receiptFileUrl: "not-a-valid-http-url",
    };

    const result = recordPaymentInputSchema.safeParse(invalidUrl);
    assert.strictEqual(result.success, false);
    if (!result.success) {
      assert.ok(result.error.flatten().fieldErrors.receiptFileUrl);
    }
  });

  it("should validate dispute reason payload", () => {
    const validDispute = {
      reason: "Bank statement does not show the transferred rent amount.",
    };

    const result = disputePaymentInputSchema.safeParse(validDispute);
    assert.strictEqual(result.success, true);
  });

  it("should reject dispute reasons that are too short", () => {
    const shortDispute = {
      reason: "No", // Under 5 characters
    };

    const result = disputePaymentInputSchema.safeParse(shortDispute);
    assert.strictEqual(result.success, false);
  });
});
