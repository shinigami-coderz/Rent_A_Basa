/**
 * Rent_A_Basa - Unit Tests for Settlement & Deduction Validators
 * File: src/server/tests/tests.validators.settlement.test.ts
 *
 * Verifies Zod validation rules for deduction claims, photo evidence,
 * tenant disputes, and proposal submissions.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createDeductionItemSchema,
  createDeductionProposalSchema,
  respondDeductionItemSchema,
  respondDeductionProposalSchema,
} from "../validators/validators.settlement";

describe("Settlement & Deduction Validators (validators.settlement.ts)", () => {
  it("should validate a completely valid deduction item claim", () => {
    const validItem = {
      areaName: "Living Room",
      title: "Broken Window Latch",
      description: "Window latch was broken and requires replacement",
      amountBdt: 1500,
      evidenceUrls: ["https://ik.imagekit.io/rentabasa/evidence/window_latch.jpg"],
    };

    const parsed = createDeductionItemSchema.parse(validItem);
    assert.strictEqual(parsed.areaName, "Living Room");
    assert.strictEqual(parsed.amountBdt, 1500);
    assert.strictEqual(parsed.evidenceUrls.length, 1);
  });

  it("should reject a deduction item with zero or negative amount", () => {
    const invalidZero = {
      areaName: "Bathroom",
      title: "Faucet leak",
      description: "Faucet washer replacement",
      amountBdt: 0,
      evidenceUrls: ["https://ik.imagekit.io/rentabasa/evidence/faucet.jpg"],
    };

    assert.throws(
      () => createDeductionItemSchema.parse(invalidZero),
      /greater than 0/
    );

    const invalidNegative = {
      ...invalidZero,
      amountBdt: -500,
    };

    assert.throws(
      () => createDeductionItemSchema.parse(invalidNegative),
      /greater than 0/
    );
  });

  it("should reject a deduction item with no evidence URLs", () => {
    const invalidNoEvidence = {
      areaName: "Kitchen",
      title: "Cabinet scratch",
      description: "Deep scratch on cabinet door",
      amountBdt: 2000,
      evidenceUrls: [],
    };

    assert.throws(
      () => createDeductionItemSchema.parse(invalidNoEvidence),
      /At least one evidence photo URL is required/
    );
  });

  it("should validate a valid proposal containing multiple items", () => {
    const proposal = {
      landlordNotes: "Inspection after move-out revealed minor damages",
      items: [
        {
          areaName: "Kitchen",
          title: "Broken Tile",
          description: "One cracked floor tile near sink",
          amountBdt: 800,
          evidenceUrls: ["https://ik.imagekit.io/rentabasa/evidence/tile.jpg"],
        },
        {
          areaName: "Bedroom",
          title: "Door Handle",
          description: "Loose handle mechanism",
          amountBdt: 600,
          evidenceUrls: ["https://ik.imagekit.io/rentabasa/evidence/door.jpg"],
        },
      ],
    };

    const parsed = createDeductionProposalSchema.parse(proposal);
    assert.strictEqual(parsed.items.length, 2);
    assert.strictEqual(parsed.landlordNotes, proposal.landlordNotes);
  });

  it("should reject a proposal with empty items list", () => {
    const emptyProposal = {
      landlordNotes: "No items",
      items: [],
    };

    assert.throws(
      () => createDeductionProposalSchema.parse(emptyProposal),
      /At least one deduction item must be included/
    );
  });

  it("should validate an accepted tenant response without comment", () => {
    const response = {
      itemId: "123e4567-e89b-42d3-a456-426614174000",
      response: "accepted" as const,
    };

    const parsed = respondDeductionItemSchema.parse(response);
    assert.strictEqual(parsed.response, "accepted");
  });

  it("should reject a disputed tenant response without sufficient explanation", () => {
    const invalidDispute = {
      itemId: "123e4567-e89b-42d3-a456-426614174000",
      response: "disputed" as const,
      comment: "No", // too short
    };

    assert.throws(
      () => respondDeductionItemSchema.parse(invalidDispute),
      /dispute explanation of at least 5 characters is required/
    );
  });

  it("should accept a disputed tenant response with valid comment and counter-evidence", () => {
    const validDispute = {
      itemId: "123e4567-e89b-42d3-a456-426614174000",
      response: "disputed" as const,
      comment: "This damage was already present at move-in as shown in log",
      evidenceUrls: ["https://ik.imagekit.io/rentabasa/evidence/move_in_tile.jpg"],
    };

    const parsed = respondDeductionItemSchema.parse(validDispute);
    assert.strictEqual(parsed.response, "disputed");
    assert.strictEqual(parsed.evidenceUrls.length, 1);
  });
});
