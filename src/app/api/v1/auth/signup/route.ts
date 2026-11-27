/**
 * Rent_A_Basa - User Registration Route Handler
 * 
 * Endpoint: POST /api/v1/auth/signup
 * 
 * Handles new tenant or landlord registration:
 * 1. Validates request body with signupSchema (phone format, password strength, disclaimer acceptance).
 * 2. Invokes services.auth.ts -> registerUser().
 * 3. Sets secure HttpOnly cookies for both access and refresh tokens.
 * 4. Returns 201 Created with safe user data (no password hash).
 */

import { NextRequest, NextResponse } from "next/server";
import { signupSchema } from "@/server/validators/validators.auth";
import { registerUser } from "@/server/services/services.auth";
import { checkRateLimit, extractClientIp } from "@/server/lib/lib.rate-limiter";
import {
  apiBadRequest,
  apiConflict,
  apiValidationError,
  apiInternalError,
} from "@/server/lib/lib.response";

export async function POST(req: NextRequest) {
  try {
    // Enforce rate limiting (SEC-06: max 10 registrations per minute per IP)
    const rateLimitResponse = checkRateLimit(req, {
      maxRequests: 10,
      windowSeconds: 60,
      keyPrefix: "auth-signup",
    });
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    const body = await req.json().catch(() => null);

    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    // Validate payload against Zod schema
    const validationResult = signupSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(
        validationResult.error,
        "Registration validation failed",
        422
      );
    }

    const ipAddress = extractClientIp(req);
    const userAgent = req.headers.get("user-agent") || "unknown";

    // Register user through service (session tokens are only minted after email verification)
    const signupResult = await registerUser(validationResult.data, {
      ipAddress,
      userAgent,
    });

    return NextResponse.json(
      {
        success: true,
        message: "User registered successfully. Please verify your email using the code or link sent to your inbox before signing in.",
        data: {
          user: signupResult.user,
          emailVerificationPending: signupResult.emailVerificationPending,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (
      error.message?.includes("already registered") ||
      error.message?.includes("already exists")
    ) {
      return apiConflict(error.message);
    }

    console.error("[POST /api/v1/auth/signup] Error:", error);
    return apiInternalError(
      error,
      "Registration failed due to an internal server error"
    );
  }
}
