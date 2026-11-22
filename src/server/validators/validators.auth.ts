/**
 * ==============================================================================
 * Rent_A_Basa - Authentication Request Validation Schemas
 * File: src/server/validators/validators.auth.ts
 *
 * Description:
 *   Strongly-typed Zod schemas for user signup, login, and session refresh.
 *   Enforces password strength, Bangladeshi phone formats (+880), email
 *   normalization, and the mandatory onboarding disclaimer acceptance check.
 * ==============================================================================
 */

import { z } from "zod";

/**
 * Validates user registration input.
 * Requires explicit acceptance of the legal onboarding disclaimer per Hard Rule 11.
 */
export const signupSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters long")
    .max(100, "Name cannot exceed 100 characters")
    .trim(),

  email: z
    .string()
    .email("Invalid email address format")
    .toLowerCase()
    .trim(),

  phone: z
    .string()
    .regex(
      /^(?:\+?880|0)?1[3-9]\d{8}$/,
      "Invalid Bangladeshi phone number (e.g. +8801712345678 or 01712345678)"
    )
    .trim(),

  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(72, "Password cannot exceed 72 characters (bcrypt limitation)")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),

  role: z.enum(["tenant", "landlord"], {
    message: "Role must be either 'tenant' or 'landlord'",
  }),

  /**
   * Mandatory legal disclaimer acceptance check.
   * Registration is rejected if false per docs/11-SECURITY-PRIVACY-COMPLIANCE.md §1.
   */
  disclaimerAccepted: z.literal(true, {
    message: "You must read and accept the Rent_A_Basa platform disclaimer to register",
  }),
});

export type SignupInput = z.infer<typeof signupSchema>;

/**
 * Validates user login input.
 */
export const loginSchema = z.object({
  email: z
    .string()
    .email("Invalid email address format")
    .toLowerCase()
    .trim(),

  password: z
    .string()
    .min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

/**
 * Validates session refresh token request.
 */
export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});

export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
