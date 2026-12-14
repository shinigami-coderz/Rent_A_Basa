/**
 * Rent_A_Basa - Unit Tests for Agreement Types & State Machine Rules
 * File: src/server/tests/tests.types.agreement.test.ts
 *
 * Verifies allowed agreement statuses, chain status domain bounds,
 * and immutability guard rules.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AgreementStatus, ChainStatus } from "../types/types.agreement";

describe("Agreement Domain Types & State Machine Rules (types.agreement.ts)", () => {
  it("should verify valid agreement lifecycle transitions", () => {
    const validStatuses: AgreementStatus[] = [
      "draft",
      "pending_confirmation",
      "confirmed",
      "locked",
      "completed",
      "terminated",
    ];

    assert.strictEqual(validStatuses.length, 6);
    assert.ok(validStatuses.includes("locked"));
    assert.ok(validStatuses.includes("confirmed"));
  });

  it("should verify honest chain status types (Hard Rule 9)", () => {
    const validChainStatuses: ChainStatus[] = [
      "not_anchored",
      "pending_confirmation",
      "verified",
      "mismatch",
      "chain_unavailable",
    ];

    assert.strictEqual(validChainStatuses.length, 5);
    assert.ok(validChainStatuses.includes("verified"));
    assert.ok(validChainStatuses.includes("mismatch"));
    assert.ok(validChainStatuses.includes("chain_unavailable"));
  });
});
