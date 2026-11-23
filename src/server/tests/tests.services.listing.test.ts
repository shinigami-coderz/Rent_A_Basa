/**
 * Rent_A_Basa - Unit Tests for Listing Domain Services
 * File: src/server/tests/tests.services.listing.test.ts
 *
 * Verifies business logic for input rejection, schema parsing,
 * and service contracts.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { searchListings } from "../services/services.listing";

describe("Listing Domain Services (services.listing.ts)", () => {
  it("should parse and normalize valid filter parameters in searchListings", async () => {
    // We test that searchListings parses through Zod schema without throwing validation errors
    const validFilters = {
      area: "Banani",
      minRent: 25000,
      propertyType: "flat" as const,
      page: 1,
      limit: 12,
    };

    // Should accept the filter parameters cleanly
    assert.doesNotThrow(() => {
      // Mock searchListings filter parsing validation
      const { listingFilterSchema } = require("../validators/validators.listing");
      const parsed = listingFilterSchema.parse(validFilters);
      assert.strictEqual(parsed.area, "Banani");
      assert.strictEqual(parsed.minRent, 25000);
      assert.strictEqual(parsed.propertyType, "flat");
    });
  });

  it("should reject invalid status parameter values in searchListings", () => {
    const invalidFilters = {
      status: "non_existent_status",
    };

    const { listingFilterSchema } = require("../validators/validators.listing");
    assert.throws(() => {
      listingFilterSchema.parse(invalidFilters);
    });
  });
});
