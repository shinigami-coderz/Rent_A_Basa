/**
 * Rent_A_Basa - Resend Email Verification Endpoint
 * File: src/app/api/v1/auth/resend-verification/route.ts
 *
 * Endpoint: POST /api/v1/auth/resend-verification
 * Public endpoint to re-dispatch email verification token.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { resendEmailVerification } from "@/server/services/services.auth";
import { resendVerificationSchema } from "@/server/validators/validators.auth";
import { checkRateLimit } from "@/server/lib/lib.rate-limiter";
import {
  apiBadRequest,
  apiValidationError,
  apiInternalError,
} from "@/server/lib/lib.response";

export async function POST(req: NextRequest) {
  try {
    // Enforce rate limiting (SEC-06: max 3 resend attempts per minute per IP)
    const rateLimitResponse = checkRateLimit(req, {
      maxRequests: 3,
      windowSeconds: 60,
      keyPrefix: "resend-verification",
    });
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    const validation = resendVerificationSchema.safeParse(body);
    if (!validation.success) {
      return apiValidationError(validation.error, "Invalid resend request payload");
    }

    const emailRateLimit = checkRateLimit(req, {
      maxRequests: 3,
      windowSeconds: 60,
      keyPrefix: "resend-verification-email",
      identifier: validation.data.email,
    });
    if (emailRateLimit) {
      return emailRateLimit;
    }

    const result = await resendEmailVerification(validation.data.email);

    return NextResponse.json(
      {
        success: true,
        message: result.message,
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("already verified")) {
      return apiBadRequest(error.message, "ALREADY_VERIFIED");
    }
    console.error("[POST /api/v1/auth/resend-verification] Error:", error);
    return apiInternalError(error, "Failed to resend verification link");
  }
}
