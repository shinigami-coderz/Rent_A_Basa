/**
 * Rent_A_Basa - Agreement Template Parameter Validation Schemas
 * File: src/server/validators/validators.agreement.ts
 *
 * Description:
 *   Validates structured tenancy agreement terms for the three pre-defined,
 *   audited legal templates:
 *     1. FixedTermTenancy (standard residential flat/duplex)
 *     2. SubletRoom (shared flat or bachelor sublet)
 *     3. CommercialShop (commercial retail or office space)
 *
 * Rules:
 *   - Money values are positive numbers in BDT (numeric(12,2) in DB).
 *   - rentDueDay must be between 1 and 28 (avoids month-end date rollover issues).
 *   - startDate must be strictly before endDate.
 *   - rentIncrementType: 'none', 'fixed_bdt', or 'percentage'.
 *   - ZERO AI writes contract code (Hard Rule 4). All terms are structured and validated.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { z } from "zod";

/**
 * Permitted contract template identifiers
 */
export const templateTypeSchema = z.enum([
  "FixedTermTenancy",
  "SubletRoom",
  "CommercialShop",
]);

export type TemplateType = z.infer<typeof templateTypeSchema>;

/**
 * Rent increment policy rules (strictly evaluated by deterministic money maths)
 */
export const rentIncrementPolicySchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("none"),
  }),
  z.object({
    type: z.literal("fixed_bdt"),
    amountBdt: z.number().positive("Increment amount must be positive in BDT"),
    effectiveAfterMonths: z.number().int().min(6, "Increment can only apply after at least 6 months"),
  }),
  z.object({
    type: z.literal("percentage"),
    percentage: z.number().min(1).max(20, "Annual percentage increment cannot exceed 20%"),
    effectiveAfterMonths: z.number().int().min(6, "Increment can only apply after at least 6 months"),
    maxCapBdt: z.number().positive().optional(),
  }),
]);

/**
 * Utility responsibility breakdown
 */
export const utilityResponsibilitiesSchema = z.object({
  electricity: z.enum(["landlord", "tenant", "split"]),
  water: z.enum(["landlord", "tenant", "split"]),
  gas: z.enum(["landlord", "tenant", "split"]),
  serviceCharge: z.enum(["landlord", "tenant", "split"]),
  internet: z.enum(["landlord", "tenant", "split"]).optional().default("tenant"),
});

/**
 * Base terms common to all tenancy agreement templates
 */
const baseAgreementTermsSchema = z.object({
  templateType: templateTypeSchema,
  templateVersion: z.string().default("1.0.0"),
  monthlyRentBdt: z
    .number()
    .positive("Monthly rent must be a positive BDT amount")
    .max(10000000, "Monthly rent exceeds limit"),
  depositBdt: z
    .number()
    .nonnegative("Deposit cannot be negative")
    .max(50000000, "Deposit exceeds limit"),
  rentDueDay: z
    .number()
    .int()
    .min(1, "Rent due day must be between 1 and 28")
    .max(28, "Rent due day cannot exceed 28 to prevent month-end rollover errors"),
  noticePeriodDays: z
    .number()
    .int()
    .min(30, "Notice period must be at least 30 days")
    .max(180, "Notice period cannot exceed 180 days"),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must be formatted as YYYY-MM-DD"),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "End date must be formatted as YYYY-MM-DD"),
  utilities: utilityResponsibilitiesSchema,
  rentIncrement: rentIncrementPolicySchema.default({ type: "none" }),
  customRules: z.array(z.string().max(200)).max(20).optional().default([]),
});

/**
 * Complete agreement terms schema with cross-field date validation
 */
export const agreementTermsSchema = baseAgreementTermsSchema.refine(
  (data) => {
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    return start.getTime() < end.getTime();
  },
  {
    message: "Start date must be strictly before end date",
    path: ["endDate"],
  }
);

export type AgreementTerms = z.infer<typeof agreementTermsSchema>;

/**
 * Input schema for initiating an agreement draft
 */
export const createAgreementDraftSchema = z.object({
  propertyId: z.string().uuid("Property/Listing ID must be a valid UUID").optional().nullable(),
  landlordId: z.string().uuid("Landlord ID must be a valid UUID"),
  tenantId: z.string().uuid("Tenant ID must be a valid UUID"),
  terms: agreementTermsSchema,
});

export type CreateAgreementDraftInput = z.infer<typeof createAgreementDraftSchema>;
