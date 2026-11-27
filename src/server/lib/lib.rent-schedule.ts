/**
 * Rent_A_Basa - Deterministic Rent Schedule Generator
 * File: src/server/lib/lib.rent-schedule.ts
 *
 * Description:
 *   Generates monthly scheduled payment slices for a tenancy agreement.
 *   Calculates period start/end dates, monthly due dates, and applies
 *   deterministic rent increment policy math (Fixed BDT or Percentage with cap).
 *
 * Complies with:
 *   - Hard Rule 1 (No money movement / records only)
 *   - Deterministic Money Maths: BDT rounded to whole units or 2 decimals (no floats)
 *   - Date safety: rentDueDay clamped to 1-28 avoiding month-end rollover discrepancies.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { AgreementTerms } from "../validators/validators.agreement";

/**
 * Single monthly payment entry in the generated schedule
 */
export interface ScheduledRentPayment {
  agreementId: string;
  periodStartDate: string; // YYYY-MM-DD
  periodEndDate: string;   // YYYY-MM-DD
  dueDate: string;         // YYYY-MM-DD
  amountBdt: number;
  monthIndex: number;      // 0-indexed month sequence
}

/**
 * Helper to format Date object into YYYY-MM-DD string
 */
function formatDateToIso(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Computes the rent amount for a specific month index based on the agreement's increment policy.
 *
 * @param baseRent - Initial monthly rent in BDT
 * @param monthIndex - 0-indexed month number in tenancy (0 = first month)
 * @param incrementPolicy - Agreement's rent increment rules
 * @returns Calculated monthly rent amount in BDT
 */
export function calculateRentForMonth(
  baseRent: number,
  monthIndex: number,
  incrementPolicy: AgreementTerms["rentIncrement"]
): number {
  if (!incrementPolicy || incrementPolicy.type === "none") {
    return baseRent;
  }

  const effectiveMonths = incrementPolicy.effectiveAfterMonths;

  // If the increment has not taken effect yet
  if (monthIndex < effectiveMonths) {
    return baseRent;
  }

  // Calculate increment cycles (e.g. effectiveAfterMonths = 12 means year 2 gets 1 cycle, year 3 gets 2 cycles)
  const cycles = Math.floor(monthIndex / effectiveMonths);

  const basePaisa = Math.round(baseRent * 100);

  if (incrementPolicy.type === "fixed_bdt") {
    const incPaisa = Math.round(incrementPolicy.amountBdt * 100);
    return Math.round((basePaisa + cycles * incPaisa) / 100);
  }

  if (incrementPolicy.type === "percentage") {
    let incrementPaisa = Math.round((basePaisa * incrementPolicy.percentage) / 100);
    if (incrementPolicy.maxCapBdt !== undefined) {
      const capPaisa = Math.round(incrementPolicy.maxCapBdt * 100);
      if (incrementPaisa > capPaisa) {
        incrementPaisa = capPaisa;
      }
    }
    return Math.round((basePaisa + cycles * incrementPaisa) / 100);
  }

  return baseRent;
}

/**
 * Generates the complete monthly rent payment schedule for a tenancy agreement.
 *
 * @param agreementId - UUID of the agreement
 * @param terms - Validated agreement terms
 * @returns Array of ScheduledRentPayment entries
 */
export function generateRentSchedule(
  agreementId: string,
  terms: AgreementTerms
): ScheduledRentPayment[] {
  const schedule: ScheduledRentPayment[] = [];

  const startDate = new Date(terms.startDate);
  const endDate = new Date(terms.endDate);

  let currentPeriodStart = new Date(Date.UTC(
    startDate.getUTCFullYear(),
    startDate.getUTCMonth(),
    startDate.getUTCDate()
  ));

  let monthIndex = 0;

  while (currentPeriodStart.getTime() < endDate.getTime()) {
    // Period start date
    const pStart = new Date(currentPeriodStart);

    // Period end date is 1 month later minus 1 day, or clamped to agreement endDate
    const nextMonth = new Date(Date.UTC(
      pStart.getUTCFullYear(),
      pStart.getUTCMonth() + 1,
      pStart.getUTCDate()
    ));

    const pEndCandidate = new Date(nextMonth.getTime() - 24 * 60 * 60 * 1000);
    const pEnd = pEndCandidate.getTime() > endDate.getTime() ? new Date(endDate) : pEndCandidate;

    // Due date: rentDueDay of the current period's month, clamped to 1-28
    const dueDayClamped = Math.min(Math.max(terms.rentDueDay, 1), 28);
    const dueDate = new Date(Date.UTC(
      pStart.getUTCFullYear(),
      pStart.getUTCMonth(),
      dueDayClamped
    ));

    // Calculate rent for this period based on increment policy
    const amountBdt = calculateRentForMonth(
      terms.monthlyRentBdt,
      monthIndex,
      terms.rentIncrement
    );

    schedule.push({
      agreementId,
      periodStartDate: formatDateToIso(pStart),
      periodEndDate: formatDateToIso(pEnd),
      dueDate: formatDateToIso(dueDate),
      amountBdt,
      monthIndex,
    });

    // Advance to next month period
    currentPeriodStart = nextMonth;
    monthIndex++;
  }

  return schedule;
}
