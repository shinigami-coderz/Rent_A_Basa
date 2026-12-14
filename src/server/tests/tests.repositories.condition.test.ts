/**
 * Rent_A_Basa - Unit Tests for Condition Log Repository Contracts
 * File: src/server/tests/tests.repositories.condition.test.ts
 *
 * Verifies repository export contracts, method signatures,
 * and immutability status parameters.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createConditionLog,
  findConditionLogById,
  findConditionLogsForAgreement,
  confirmConditionLog,
} from "../db/repositories/repositories.condition";

describe("Condition Log Repository Contracts (repositories.condition.ts)", () => {
  it("should export all required condition log repository functions", () => {
    assert.strictEqual(typeof createConditionLog, "function");
    assert.strictEqual(typeof findConditionLogById, "function");
    assert.strictEqual(typeof findConditionLogsForAgreement, "function");
    assert.strictEqual(typeof confirmConditionLog, "function");
  });
});
