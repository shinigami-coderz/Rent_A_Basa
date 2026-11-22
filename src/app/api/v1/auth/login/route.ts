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
    const validationResult = loginSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid login credentials format",
            details: validationResult.error.flatten().fieldErrors,
          },
        },
        { status: 422 }
      );
    }

    // Extract client IP and User-Agent for audit log tracking
    const forwardedFor = req.headers.get("x-forwarded-for");
    const ipAddress = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "unknown";

    // Authenticate credentials via domain service
    const authResult = await authenticateUser(validationResult.data, {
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
      { status: 200 }
    );

    // Attach secure HttpOnly cookies
    setAuthCookies(response, {
      accessToken: authResult.accessToken,
      refreshToken: authResult.refreshToken,
    });

    return response;
  } catch (error: any) {
    if (
      error.message?.includes("Invalid email or password") ||
      error.message?.includes("deactivated")
    ) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: error.message,
          },
        },
        { status: 401 }
      );
    }

    console.error("[POST /api/v1/auth/login] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Login failed due to an internal server error",
        },
      },
      { status: 500 }
    );
  }
}
