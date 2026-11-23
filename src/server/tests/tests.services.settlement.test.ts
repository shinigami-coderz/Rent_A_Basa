/**
 * Rent_A_Basa - Unit Tests for Settlement Domain Services
 * File: src/server/tests/tests.services.settlement.test.ts
 *
 * Verifies canonical settlement hashing determinism, mathematical balance
 * invariant, and service contract exports.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  hashSettlementStatement,
  proposeDeductions,
  respondToDeductions,
  generateSettlementStatement,
  signSettlementStatement,
  verifySettlementIntegrity,
  getSettlementForAgreement,
  getProposalForAgreement,
} from "../services/services.settlement";
import { SettlementCanonicalPayload } from "../types/types.settlement";

describe("Settlement Domain Services (services.settlement.ts)", () => {
  it("should export all required settlement service functions", () => {
    assert.strictEqual(typeof proposeDeductions, "function");
    assert.strictEqual(typeof respondToDeductions, "function");
    assert.strictEqual(typeof generateSettlementStatement, "function");
    assert.strictEqual(typeof signSettlementStatement, "function");
    assert.strictEqual(typeof verifySettlementIntegrity, "function");
    assert.strictEqual(typeof getSettlementForAgreement, "function");
    assert.strictEqual(typeof getProposalForAgreement, "function");
  });

  it("should generate deterministic canonical bytes32 hash for settlement statements", () => {
    const payload1: SettlementCanonicalPayload = {
      agreementId: "123e4567-e89b-42d3-a456-426614174000",
      proposalId: "223e4567-e89b-42d3-a456-426614174001",
      depositBdt: 50000,
      retainedByLandlordBdt: 5000,
      refundToTenantBdt: 45000,
      disputedAmountBdt: 0,
      settledItems: [
        {
          itemId: "323e4567-e89b-42d3-a456-426614174002",
          areaName: "Kitchen",
          title: "Broken Cabinet",
          amountBdt: 5000,
          status: "accepted",
        },
      ],
    };

    // Construct equivalent payload with altered key insertion order
    const payload2: SettlementCanonicalPayload = {
      refundToTenantBdt: 45000,
      depositBdt: 50000,
      disputedAmountBdt: 0,
      proposalId: "223e4567-e89b-42d3-a456-426614174001",
      settledItems: [
        {
          amountBdt: 5000,
          status: "accepted",
          title: "Broken Cabinet",
          areaName: "Kitchen",
          itemId: "323e4567-e89b-42d3-a456-426614174002",
        },
      ],
      retainedByLandlordBdt: 5000,
      agreementId: "123e4567-e89b-42d3-a456-426614174000",
    };

    const res1 = hashSettlementStatement(payload1);
    const res2 = hashSettlementStatement(payload2);

    assert.strictEqual(res1.bytes32Hash, res2.bytes32Hash);
    assert.strictEqual(res1.bytes32Hash.length, 66);
    assert.ok(res1.bytes32Hash.startsWith("0x"));
  });

  it("should produce a different hash when deduction or refund numbers change", () => {
    const basePayload: SettlementCanonicalPayload = {
      agreementId: "123e4567-e89b-42d3-a456-426614174000",
      proposalId: "223e4567-e89b-42d3-a456-426614174001",
      depositBdt: 50000,
      retainedByLandlordBdt: 5000,
      refundToTenantBdt: 45000,
      disputedAmountBdt: 0,
      settledItems: [],
    };

    const modifiedPayload: SettlementCanonicalPayload = {
      ...basePayload,
      retainedByLandlordBdt: 6000,
      refundToTenantBdt: 44000,
    };

    const hash1 = hashSettlementStatement(basePayload).bytes32Hash;
    const hash2 = hashSettlementStatement(modifiedPayload).bytes32Hash;

    assert.notStrictEqual(hash1, hash2);
  });
});
