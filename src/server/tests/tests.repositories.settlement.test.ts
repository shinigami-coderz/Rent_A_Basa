/**
 * Rent_A_Basa - Unit Tests for Settlement Repository Contracts
 * File: src/server/tests/tests.repositories.settlement.test.ts
 *
 * Verifies repository exports and function contract interfaces.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createDeductionProposal,
  findProposalById,
  findLatestProposalForAgreement,
  recordTenantResponses,
  createOrUpdateSettlement,
  recordSettlementSignature,
  findSettlementByAgreementId,
  findSettlementById,
} from "../db/repositories/repositories.settlement";

describe("Settlement Repository Contracts (repositories.settlement.ts)", () => {
  it("should export all required settlement repository functions", () => {
    assert.strictEqual(typeof createDeductionProposal, "function");
    assert.strictEqual(typeof findProposalById, "function");
    assert.strictEqual(typeof findLatestProposalForAgreement, "function");
    assert.strictEqual(typeof recordTenantResponses, "function");
    assert.strictEqual(typeof createOrUpdateSettlement, "function");
    assert.strictEqual(typeof recordSettlementSignature, "function");
    assert.strictEqual(typeof findSettlementByAgreementId, "function");
    assert.strictEqual(typeof findSettlementById, "function");
  });
});
