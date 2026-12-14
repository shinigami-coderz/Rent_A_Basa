/**
 * Rent_A_Basa - Unit Tests for Agreement Template Parameter Validators
 * File: src/server/tests/tests.validators.agreement.test.ts
 *
 * Verifies validation rules for tenancy templates (FixedTermTenancy, SubletRoom, CommercialShop),
 * date constraints, rentDueDay limits (1-28), and rent increment policies.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  agreementTermsSchema,
  createAgreementDraftSchema,
} from "../validators/validators.agreement";

describe("Agreement Template Validators (validators.agreement.ts)", () => {
  const validTerms = {
    templateType: "FixedTermTenancy" as const,
    templateVersion: "1.0.0",
    monthlyRentBdt: 25000,
    depositBdt: 50000,
    rentDueDay: 5,
    noticePeriodDays: 60,
    startDate: "2026-12-01",
    endDate: "2027-11-30",
    utilities: {
      electricity: "tenant" as const,
      water: "landlord" as const,
      gas: "landlord" as const,
      serviceCharge: "tenant" as const,
      internet: "tenant" as const,
    },
    rentIncrement: {
      type: "none" as const,
    },
    customRules: ["No smoking inside the premises", "Keep common stairways clear"],
  };

  it("should validate complete, valid FixedTermTenancy terms", () => {
    const result = agreementTermsSchema.safeParse(validTerms);
    assert.strictEqual(result.success, true);
  });

  it("should reject terms when rentDueDay exceeds 28 (month-end rollover guard)", () => {
    const invalidDueDay = {
      ...validTerms,
      rentDueDay: 31,
    };
    const result = agreementTermsSchema.safeParse(invalidDueDay);
    assert.strictEqual(result.success, false);
    if (!result.success) {
      assert.ok(result.error.flatten().fieldErrors.rentDueDay);
    }
  });

  it("should reject terms when startDate is on or after endDate", () => {
    const invalidDates = {
      ...validTerms,
      startDate: "2027-01-01",
      endDate: "2026-12-31", // End date before start date
    };
    const result = agreementTermsSchema.safeParse(invalidDates);
    assert.strictEqual(result.success, false);
    if (!result.success) {
      assert.ok(result.error.flatten().fieldErrors.endDate);
    }
  });

  it("should validate percentage rent increment policy within allowed threshold", () => {
    const termsWithPercentageIncrement = {
      ...validTerms,
      rentIncrement: {
        type: "percentage" as const,
        percentage: 10,
        effectiveAfterMonths: 12,
        maxCapBdt: 3000,
      },
    };
    const result = agreementTermsSchema.safeParse(termsWithPercentageIncrement);
    assert.strictEqual(result.success, true);
  });

  it("should reject excessive percentage rent increment over 20%", () => {
    const excessiveIncrement = {
      ...validTerms,
      rentIncrement: {
        type: "percentage" as const,
        percentage: 35, // Exceeds 20% limit
        effectiveAfterMonths: 12,
      },
    };
    const result = agreementTermsSchema.safeParse(excessiveIncrement);
    assert.strictEqual(result.success, false);
  });

  it("should validate draft initiation schema with UUIDs", () => {
    const draftPayload = {
      propertyId: "123e4567-e89b-12d3-a456-426614174000",
      landlordId: "123e4567-e89b-12d3-a456-426614174001",
      tenantId: "123e4567-e89b-12d3-a456-426614174002",
      terms: validTerms,
    };
    const result = createAgreementDraftSchema.safeParse(draftPayload);
    assert.strictEqual(result.success, true);
  });
});
