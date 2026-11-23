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
import { apiUnauthorized, apiInternalError } from "@/server/lib/lib.response";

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
      return apiUnauthorized("Authentication required: Missing access token");
    }

    // Verify token cryptographically
    const payload = await verifyAccessToken(token);
    if (!payload) {
      return apiUnauthorized("Authentication failed: Invalid or expired access token");
    }

    // Retrieve fresh user record from database
    const user = await findUserById(payload.userId);
    if (!user) {
      return apiUnauthorized("Authentication failed: User account no longer exists");
    }

    return NextResponse.json(
      {
        success: true,
        message: "Authenticated user profile retrieved successfully",
        data: {
          user: toSafeUser(user),
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[GET /api/v1/auth/me] Error:", error);
    return apiInternalError(
      error,
      "Failed to retrieve current user profile"
    );
  }
}
