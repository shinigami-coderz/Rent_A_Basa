/**
 * Rent_A_Basa - Unit Tests for Rent Schedule Generator & Money Maths
 * File: src/server/tests/tests.lib.rent-schedule.test.ts
 *
 * Verifies monthly period generation, rentDueDay clamping (1-28),
 * and rent increment calculations (flat, fixed BDT, percentage with cap).
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  generateRentSchedule,
  calculateRentForMonth,
} from "../lib/lib.rent-schedule";
import { AgreementTerms } from "../validators/validators.agreement";

describe("Deterministic Rent Schedule Generator (lib.rent-schedule.ts)", () => {
  const baseTerms: AgreementTerms = {
    templateType: "FixedTermTenancy",
    templateVersion: "1.0.0",
    monthlyRentBdt: 20000,
    depositBdt: 40000,
    rentDueDay: 5,
    noticePeriodDays: 60,
    startDate: "2026-01-01",
    endDate: "2026-12-31",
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

  it("should generate exactly 12 monthly periods for a 1-year tenancy", () => {
    const schedule = generateRentSchedule("mock-agreement-id", baseTerms);

    assert.strictEqual(schedule.length, 12);
    assert.strictEqual(schedule[0].periodStartDate, "2026-01-01");
    assert.strictEqual(schedule[0].dueDate, "2026-01-05");
    assert.strictEqual(schedule[0].amountBdt, 20000);
    assert.strictEqual(schedule[11].periodEndDate, "2026-12-31");
  });

  it("should clamp due dates within 1-28", () => {
    const termsWithDay28: AgreementTerms = {
      ...baseTerms,
      rentDueDay: 28,
    };

    const schedule = generateRentSchedule("mock-agreement-id", termsWithDay28);
    // February due date should safely be 2026-02-28 without overflowing into March
    const febEntry = schedule[1];
    assert.strictEqual(febEntry.dueDate, "2026-02-28");
  });

  it("should correctly calculate fixed BDT increment after effective months", () => {
    const fixedPolicy: AgreementTerms["rentIncrement"] = {
      type: "fixed_bdt",
      amountBdt: 2000,
      effectiveAfterMonths: 12,
    };

    // Month 0 to 11: base rent
    assert.strictEqual(calculateRentForMonth(20000, 0, fixedPolicy), 20000);
    assert.strictEqual(calculateRentForMonth(20000, 11, fixedPolicy), 20000);

    // Month 12: base + 2000 = 22000
    assert.strictEqual(calculateRentForMonth(20000, 12, fixedPolicy), 22000);

    // Month 24: base + 4000 = 24000
    assert.strictEqual(calculateRentForMonth(20000, 24, fixedPolicy), 24000);
  });

  it("should correctly calculate percentage rent increment with cap", () => {
    const percentagePolicy: AgreementTerms["rentIncrement"] = {
      type: "percentage",
      percentage: 10, // 10% of 20000 is 2000, but capped at 1500
      effectiveAfterMonths: 12,
      maxCapBdt: 1500,
    };

    // Year 1 (month 0-11): 20000
    assert.strictEqual(calculateRentForMonth(20000, 5, percentagePolicy), 20000);

    // Year 2 (month 12): 20000 + capped 1500 = 21500
    assert.strictEqual(calculateRentForMonth(20000, 12, percentagePolicy), 21500);
  });
});
