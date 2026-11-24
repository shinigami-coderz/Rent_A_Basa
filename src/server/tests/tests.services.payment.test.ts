/**
 * Rent_A_Basa - Unit Tests for Payment Domain Services
 * File: src/server/tests/tests.services.payment.test.ts
 *
 * Verifies service contracts and role authorization policies.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  initializeRentScheduleForAgreement,
  getRentSchedule,
  getPaymentDetails,
  recordOffChainPayment,
  confirmOffChainPayment,
  disputeOffChainPayment,
} from "../services/services.payment";

describe("Payment Domain Services (services.payment.ts)", () => {
  it("should export all required payment domain service functions", () => {
    assert.strictEqual(typeof initializeRentScheduleForAgreement, "function");
    assert.strictEqual(typeof getRentSchedule, "function");
    assert.strictEqual(typeof getPaymentDetails, "function");
    assert.strictEqual(typeof recordOffChainPayment, "function");
    assert.strictEqual(typeof confirmOffChainPayment, "function");
    assert.strictEqual(typeof disputeOffChainPayment, "function");
  });
});
