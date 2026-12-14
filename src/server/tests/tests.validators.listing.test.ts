/**
 * Rent_A_Basa - Unit Tests for Listing Validators & Schemas
 * File: src/server/tests/tests.validators.listing.test.ts
 *
 * Verifies Zod validation rules for creating listings, financial constraints
 * (strictly positive BDT amounts), date formats, and filtering schemas.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createListingSchema,
  listingFilterSchema,
} from "../validators/validators.listing";

describe("Listing Validators (validators.listing.ts)", () => {
  const validListingPayload = {
    kind: "vacancy" as const,
    title: "Spacious 3-Bed Family Apartment in Dhanmondi",
    description: "Well-ventilated apartment with modern fittings, south-facing balcony, and dedicated parking space.",
    propertyType: "flat" as const,
    area: "Dhanmondi",
    address: "House 42, Road 9/A, Dhanmondi R/A, Dhaka",
    monthlyRentBdt: 35000,
    depositBdt: 70000,
    bedrooms: 3,
    bathrooms: 3,
    sqft: 1650,
    amenities: ["lift", "generator", "gas_line", "parking"],
    availableFrom: "2026-12-01",
    photos: [
      {
        imagekitFileId: "img_test_123",
        url: "https://ik.imagekit.io/rentabasa/sample.jpg",
        sortOrder: 0,
      },
    ],
  };

  it("should validate a correct listing creation payload", () => {
    const result = createListingSchema.safeParse(validListingPayload);
    assert.strictEqual(result.success, true);
  });

  it("should reject listing with zero or negative rent", () => {
    const invalidRent = {
      ...validListingPayload,
      monthlyRentBdt: 0,
    };
    const result = createListingSchema.safeParse(invalidRent);
    assert.strictEqual(result.success, false);
    if (!result.success) {
      assert.ok(result.error.flatten().fieldErrors.monthlyRentBdt);
    }
  });

  it("should reject listing with negative deposit", () => {
    const invalidDeposit = {
      ...validListingPayload,
      depositBdt: -500,
    };
    const result = createListingSchema.safeParse(invalidDeposit);
    assert.strictEqual(result.success, false);
  });

  it("should reject invalid date format for availableFrom", () => {
    const invalidDate = {
      ...validListingPayload,
      availableFrom: "01-12-2026", // Not YYYY-MM-DD
    };
    const result = createListingSchema.safeParse(invalidDate);
    assert.strictEqual(result.success, false);
  });

  it("should validate search filter query parameters with coercions", () => {
    const filterInput = {
      area: "Mirpur",
      minRent: "15000",
      maxRent: "25000",
      page: "2",
      limit: "10",
    };
    const result = listingFilterSchema.safeParse(filterInput);
    assert.strictEqual(result.success, true);
    if (result.success) {
      assert.strictEqual(result.data.minRent, 15000);
      assert.strictEqual(result.data.page, 2);
    }
  });
});
