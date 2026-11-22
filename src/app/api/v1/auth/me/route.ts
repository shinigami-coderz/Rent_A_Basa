/**
 * Rent_A_Basa - Current Authenticated User Route Handler
 * 
 * Endpoint: GET /api/v1/auth/me
 * 
 * Returns the currently authenticated user's profile:
 * 1. Checks Authorization header Bearer token or HttpOnly rent_a_basa_access_token cookie.
 * 2. Cryptographically verifies JWT access token with jose (HS256).
 * 3. Fetches user by ID from PostgreSQL repository.
 * 4. Returns 200 OK with SafeUser (no password hash).
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyAccessToken } from "@/server/lib/lib.jwt";
import { findUserById, toSafeUser } from "@/server/db/repositories/repositories.user";
import { ACCESS_TOKEN_COOKIE_NAME } from "@/server/lib/lib.cookies";

export async function GET(req: NextRequest) {
  try {
    let token: string | null = null;

    // Check Authorization header first
    const authHeader = req.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }

    // Fall back to HttpOnly cookie
    if (!token) {
      token = req.cookies.get(ACCESS_TOKEN_COOKIE_NAME)?.value || null;
    }

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Missing authentication token",
          },
        },
        { status: 401 }
      );
    }

    // Verify token cryptographically
    const payload = await verifyAccessToken(token);
    if (!payload) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Invalid or expired access token",
          },
        },
        { status: 401 }
      );
    }

    // Retrieve fresh user record from database
    const user = await findUserById(payload.userId);
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "User account no longer exists",
          },
        },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          user: toSafeUser(user),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[GET /api/v1/auth/me] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to retrieve current user profile",
        },
      },
      { status: 500 }
    );
  }
}
