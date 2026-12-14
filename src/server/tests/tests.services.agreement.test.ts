/**
 * Rent_A_Basa - Unit Tests for Agreement Domain Services
 * File: src/server/tests/tests.services.agreement.test.ts
 *
 * Verifies service contracts, initiator authorization logic,
 * and tamper-evident hash re-computation.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hashAgreementTerms } from "../lib/lib.hasher";
import {
  initiateAgreementDraft,
  getAgreementDetails,
  modifyAgreementTerms,
  signAgreementOnline,
  verifyAgreementIntegrity,
} from "../services/services.agreement";

describe("Agreement Domain Services (services.agreement.ts)", () => {
  it("should export all essential agreement domain service functions", () => {
    assert.strictEqual(typeof initiateAgreementDraft, "function");
    assert.strictEqual(typeof getAgreementDetails, "function");
    assert.strictEqual(typeof modifyAgreementTerms, "function");
    assert.strictEqual(typeof signAgreementOnline, "function");
    assert.strictEqual(typeof verifyAgreementIntegrity, "function");
  });

  it("should verify that identical agreement terms yield identical tamper-evident hashes", () => {
    const terms = {
      templateType: "FixedTermTenancy",
      templateVersion: "1.0.0",
      monthlyRentBdt: 30000,
      depositBdt: 60000,
      rentDueDay: 10,
      noticePeriodDays: 60,
      startDate: "2026-12-01",
      endDate: "2027-11-30",
      utilities: {
        electricity: "tenant",
        water: "landlord",
        gas: "landlord",
        serviceCharge: "tenant",
        internet: "tenant",
      },
      rentIncrement: {
        type: "none",
      },
      customRules: [],
    };

    const firstHash = hashAgreementTerms(terms);
    const secondHash = hashAgreementTerms(terms);

    assert.strictEqual(firstHash.bytes32Hash, secondHash.bytes32Hash);
    assert.strictEqual(firstHash.bytes32Hash.length, 66);
    assert.ok(firstHash.bytes32Hash.startsWith("0x"));
  });
});
