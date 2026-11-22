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
import { setAuthCookies } from "@/server/lib/lib.cookies";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);

    if (!body) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Request body must be valid JSON",
          },
        },
        { status: 400 }
      );
    }

    // Validate payload against Zod schema
    const validationResult = signupSchema.safeParse(body);
    if (!validationResult.success) {
      const fieldErrors = validationResult.error.flatten().fieldErrors;
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid registration data",
            details: fieldErrors,
          },
        },
        { status: 422 }
      );
    }

    // Extract client IP and User-Agent for audit log tracking
    const forwardedFor = req.headers.get("x-forwarded-for");
    const ipAddress = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "unknown";

    // Register user through service
    const authResult = await registerUser(validationResult.data, {
      ipAddress,
      userAgent,
    });

    const response = NextResponse.json(
      {
        success: true,
        data: {
          user: authResult.user,
          tokens: {
            accessToken: authResult.accessToken,
            refreshToken: authResult.refreshToken,
            expiresInSeconds: authResult.expiresInSeconds,
          },
        },
      },
      { status: 201 }
    );

    // Attach secure HttpOnly cookies
    setAuthCookies(response, {
      accessToken: authResult.accessToken,
      refreshToken: authResult.refreshToken,
    });

    return response;
  } catch (error: any) {
    if (error.message?.includes("already registered")) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "CONFLICT",
            message: error.message,
          },
        },
        { status: 409 }
      );
    }

    console.error("[POST /api/v1/auth/signup] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Registration failed due to an internal server error",
        },
      },
      { status: 500 }
    );
  }
}
