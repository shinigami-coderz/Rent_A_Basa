/**
 * Rent_A_Basa - Forgot Password Request Endpoint
 * File: src/app/api/v1/auth/forgot-password/route.ts
 *
 * Endpoint: POST /api/v1/auth/forgot-password
 * Public endpoint to initiate password reset (sends 6-digit code & 1-click link via email).
 * Protected by sliding-window IP rate limiter and anti-user-enumeration response.
 */

import { NextRequest, NextResponse } from "next/server";
import { requestPasswordReset } from "@/server/services/services.auth";
import { forgotPasswordSchema } from "@/server/validators/validators.auth";
import { checkRateLimit, extractClientIp } from "@/server/lib/lib.rate-limiter";
import {
  apiBadRequest,
  apiNotFound,
  apiValidationError,
  apiInternalError,
} from "@/server/lib/lib.response";

export async function POST(req: NextRequest) {
  try {
    // Enforce strict rate limiting (SEC-06: max 3 password reset requests per minute per IP)
    const rateLimitResponse = checkRateLimit(req, {
      maxRequests: 3,
      windowSeconds: 60,
      keyPrefix: "auth-forgot-password",
    });
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    const validation = forgotPasswordSchema.safeParse(body);
    if (!validation.success) {
      return apiValidationError(validation.error, "Invalid forgot-password request payload", 422);
    }

    const accountRateLimit = checkRateLimit(req, {
      maxRequests: 3,
      windowSeconds: 60,
      keyPrefix: "auth-forgot-password-email",
      identifier: validation.data.email,
    });
    if (accountRateLimit) {
      return accountRateLimit;
    }

    const ipAddress = extractClientIp(req);

    const result = await requestPasswordReset(validation.data.email, { ipAddress });

    if (!result.success) {
      return apiNotFound(result.message);
    }

    return NextResponse.json(
      {
        success: true,
        message: result.message,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("[POST /api/v1/auth/forgot-password] Error:", error);
    return apiInternalError(error, "Failed to process forgot-password request");
  }
}
