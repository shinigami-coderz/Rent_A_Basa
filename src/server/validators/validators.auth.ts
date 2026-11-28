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
import { trustedMediaUrl } from "./validators.common";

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

  walletAddress: z
    .string()
    .trim()
    .regex(/^0x[a-fA-F0-9]{40}$/, "Invalid EVM wallet address format")
    .optional(),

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

/**
 * Validates email verification submission token or 6-digit code.
 */
export const verifyEmailSchema = z.union([
  z.object({
    token: z
      .string()
      .trim()
      .regex(/^[a-fA-F0-9]{12,128}$/, "Invalid verification token format"),
  }),
  z.object({
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Verification code must be a 6-digit number"),
    email: z.string().trim().toLowerCase().email("Invalid email address format"),
  }),
]);

export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

/**
 * Validates request to resend email verification token.
 */
export const resendVerificationSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Invalid email address format"),
});

export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;

/**
 * Validates forgot-password request payload.
 */
export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Invalid email address format"),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

/**
 * Strong password policy shared between signup and password reset.
 */
const strongPasswordRule = z
  .string()
  .min(8, "Password must be at least 8 characters long")
  .max(72, "Password cannot exceed 72 characters (bcrypt limitation)")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[0-9]/, "Password must contain at least one number");

/**
 * Validates password reset submission using either:
 *   - 6-digit code (+ optional email) + newPassword
 *   - 1-click hex link token + newPassword
 */
export const resetPasswordSchema = z.union([
  z.object({
    token: z
      .string()
      .trim()
      .regex(/^[a-fA-F0-9]{12,128}$/, "Invalid reset token format"),
    newPassword: strongPasswordRule,
  }),
  z.object({
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Reset verification code must be a 6-digit number"),
    email: z.string().trim().toLowerCase().email("Invalid email address format"),
    newPassword: strongPasswordRule,
  }),
]);

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

/**
 * Validates National Identity (NID) document submission.
 * Enforces Bangladeshi NID formats (old 10/17 digit smart cards, new 13 digit cards).
 */
export const verifyNidSchema = z.object({
  nidNumber: z
    .string()
    .trim()
    .min(10, "NID number must be at least 10 digits")
    .max(17, "NID number cannot exceed 17 digits")
    .regex(/^\d+$/, "NID number must contain only numbers"),

  fullName: z
    .string()
    .trim()
    .min(2, "Full legal name must be at least 2 characters long")
    .max(100, "Full legal name cannot exceed 100 characters"),

  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be in YYYY-MM-DD format"),

  nidFrontPhotoUrl: trustedMediaUrl(
    "A valid HTTPS ImageKit URL for the front of the NID document is required"
  ),

  nidBackPhotoUrl: trustedMediaUrl(
    "A valid HTTPS ImageKit URL for the back of the NID document is required"
  ),
});

export type VerifyNidInput = z.infer<typeof verifyNidSchema>;

/**
 * Validates administrator review of an NID verification submission.
 */
export const reviewVerificationSchema = z
  .object({
    action: z.enum(["approve", "reject"], {
      message: "Action must be either 'approve' or 'reject'",
    }),
    adminNotes: z
      .string()
      .max(500, "Admin notes cannot exceed 500 characters")
      .optional(),
    rejectionReason: z
      .string()
      .max(500, "Rejection reason cannot exceed 500 characters")
      .optional(),
  })
  .refine(
    (data) => {
      if (data.action === "reject" && (!data.rejectionReason || data.rejectionReason.trim().length === 0)) {
        return false;
      }
      return true;
    },
    {
      message: "Rejection reason is required when rejecting a verification request",
      path: ["rejectionReason"],
    }
  );

export type ReviewVerificationInput = z.infer<typeof reviewVerificationSchema>;
