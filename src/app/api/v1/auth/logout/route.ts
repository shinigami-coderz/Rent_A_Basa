/**
 * Rent_A_Basa - User Logout Route Handler
 * 
 * Endpoint: POST /api/v1/auth/logout
 * 
 * Logs out the authenticated user:
 * 1. Reads refresh token from body or HttpOnly cookie.
 * 2. Revokes the session in PostgreSQL if token exists.
 * 3. Clears both auth cookies.
 * 4. Returns 200 OK.
 */

import { NextRequest, NextResponse } from "next/server";
import { logoutUser } from "@/server/services/services.auth";
import { clearAuthCookies, REFRESH_TOKEN_COOKIE_NAME } from "@/server/lib/lib.cookies";

export async function POST(req: NextRequest) {
  try {
    let refreshToken: string | null = null;

    // Check JSON body
    const body = await req.json().catch(() => null);
    if (body && typeof body.refreshToken === "string") {
      refreshToken = body.refreshToken;
    }

    // Fall back to HttpOnly cookie
    if (!refreshToken) {
      refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE_NAME)?.value || null;
    }

    // If a refresh token is present, revoke the database session
    if (refreshToken) {
      await logoutUser(refreshToken);
    }

    const response = NextResponse.json(
      {
        success: true,
        message: "Logged out successfully",
        data: {
          message: "Logged out successfully",
        },
      },
      { status: 200 }
    );

    // Clear authentication cookies
    clearAuthCookies(response);

    return response;
  } catch (error: any) {
    console.error("[POST /api/v1/auth/logout] Error:", error);

    // Even if database session revocation fails, clear client cookies
    const response = NextResponse.json(
      {
        success: true,
        message: "Logged out",
        data: {
          message: "Logged out",
        },
      },
      { status: 200 }
    );

    clearAuthCookies(response);
    return response;
  }
}
