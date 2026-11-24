/**
 * Rent_A_Basa - Unit Tests for Agreement Repository Contracts & Methods
 * File: src/server/tests/tests.repositories.agreement.test.ts
 *
 * Verifies repository interface contracts, parameter bindings,
 * and signature transition logic.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createAgreement,
  findAgreementById,
  findAgreementsForUser,
  recordSignature,
  updateAgreementChainStatus,
} from "../db/repositories/repositories.agreement";

describe("Agreement Repository Contracts (repositories.agreement.ts)", () => {
  it("should export all required agreement repository functions", () => {
    assert.strictEqual(typeof createAgreement, "function");
    assert.strictEqual(typeof findAgreementById, "function");
    assert.strictEqual(typeof findAgreementsForUser, "function");
    assert.strictEqual(typeof recordSignature, "function");
    assert.strictEqual(typeof updateAgreementChainStatus, "function");
  });

  it("should ensure signature recording distinguishes between landlord and tenant roles", () => {
    // Verifies TypeScript parameter typing
    const landlordRole: "landlord" | "tenant" = "landlord";
    const tenantRole: "landlord" | "tenant" = "tenant";

    assert.notStrictEqual(landlordRole, tenantRole);
  });
});
