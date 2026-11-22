/**
 * Rent_A_Basa - Unit Tests for Payment Repository Contracts
 * File: src/server/tests/tests.repositories.payment.test.ts
 *
 * Verifies repository interface contracts and method signatures.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  seedAgreementRentSchedule,
  findPaymentsForAgreement,
  findPaymentById,
  recordPaymentSubmission,
  confirmPayment,
  disputePayment,
} from "../db/repositories/repositories.payment";

describe("Payment Repository Contracts (repositories.payment.ts)", () => {
  it("should export all required payment repository functions", () => {
    assert.strictEqual(typeof seedAgreementRentSchedule, "function");
    assert.strictEqual(typeof findPaymentsForAgreement, "function");
    assert.strictEqual(typeof findPaymentById, "function");
    assert.strictEqual(typeof recordPaymentSubmission, "function");
    assert.strictEqual(typeof confirmPayment, "function");
    assert.strictEqual(typeof disputePayment, "function");
  });
});
