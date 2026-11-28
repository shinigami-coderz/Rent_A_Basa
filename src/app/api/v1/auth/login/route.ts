/**
 * Rent_A_Basa - User Authentication Route Handler
 * 
 * Endpoint: POST /api/v1/auth/login
 * 
 * Authenticates an existing user:
 * 1. Validates request body with loginSchema.
 * 2. Invokes services.auth.ts -> authenticateUser().
 * 3. Sets secure HttpOnly cookies for access and refresh tokens.
 * 4. Returns 200 OK with authenticated user profile and tokens.
 */

import { NextRequest, NextResponse } from "next/server";
import { loginSchema } from "@/server/validators/validators.auth";
import { authenticateUser } from "@/server/services/services.auth";
import { setAuthCookies } from "@/server/lib/lib.cookies";
import { checkRateLimit, extractClientIp } from "@/server/lib/lib.rate-limiter";
import {
  apiBadRequest,
  apiError,
  apiValidationError,
  apiUnauthorized,
  apiInternalError,
} from "@/server/lib/lib.response";

export async function POST(req: NextRequest) {
  try {
    // Enforce IP rate limiting first to limit unauthenticated flood traffic
    const ipRateLimitResponse = checkRateLimit(req, {
      maxRequests: 10,
      windowSeconds: 60,
      keyPrefix: "auth-login",
    });
    if (ipRateLimitResponse) {
      return ipRateLimitResponse;
    }

    const body = await req.json().catch(() => null);

    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    // Validate payload against Zod schema
    const validationResult = loginSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(
        validationResult.error,
        "Login validation failed",
        422
      );
    }

    // Account-scoped brute-force limiter (defeats proxy-IP rotation)
    const accountRateLimitResponse = checkRateLimit(req, {
      maxRequests: 5,
      windowSeconds: 60,
      keyPrefix: "auth-login-account",
      identifier: validationResult.data.email,
      identifierOnly: true,
    });
    if (accountRateLimitResponse) {
      return accountRateLimitResponse;
    }

    const ipAddress = extractClientIp(req);
    const userAgent = req.headers.get("user-agent") || "unknown";

    // Authenticate credentials via domain service
    const authResult = await authenticateUser(validationResult.data, {
      ipAddress,
      userAgent,
    });

    const response = NextResponse.json(
      {
        success: true,
        message: "Login successful",
        data: {
          user: authResult.user,
          tokens: {
            accessToken: authResult.accessToken,
            refreshToken: authResult.refreshToken,
            expiresInSeconds: authResult.expiresInSeconds,
          },
        },
      },
      { status: 200 }
    );

    // Attach secure HttpOnly cookies
    setAuthCookies(response, {
      accessToken: authResult.accessToken,
      refreshToken: authResult.refreshToken,
    });

    return response;
  } catch (error: any) {
    if (error.message?.includes("verify your email")) {
      return apiError(error.message, 403, "EMAIL_VERIFICATION_REQUIRED");
    }

    if (
      error.message?.includes("Invalid email or password") ||
      error.message?.includes("deactivated")
    ) {
      return apiUnauthorized(error.message);
    }

    console.error("[POST /api/v1/auth/login] Error:", error);
    return apiInternalError(
      error,
      "Login failed due to an internal server error"
    );
  }
}
