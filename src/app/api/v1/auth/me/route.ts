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
import { authenticateRequest } from "@/server/lib/lib.auth";
import { findUserById, toSafeUser } from "@/server/db/repositories/repositories.user";
import { apiUnauthorized, apiInternalError } from "@/server/lib/lib.response";

export async function GET(req: NextRequest) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required or session revoked");
    }

    // Retrieve fresh user record from database
    const user = await findUserById(authUser.userId);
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
