/**
 * Rent_A_Basa - Token Refresh Route Handler
 * 
 * Endpoint: POST /api/v1/auth/refresh
 * 
 * Rotates an active session's refresh token and issues a new access token:
 * 1. Reads refreshToken from body or HttpOnly rent_a_basa_refresh_token cookie.
 * 2. Invokes services.auth.ts -> refreshSession().
 * 3. Attaches updated HttpOnly cookies.
 * 4. Returns 200 OK with fresh tokens.
 */

import { NextRequest, NextResponse } from "next/server";
import { refreshSession } from "@/server/services/services.auth";
import { setAuthCookies, REFRESH_TOKEN_COOKIE_NAME } from "@/server/lib/lib.cookies";

export async function POST(req: NextRequest) {
  try {
    let refreshToken: string | null = null;

    // Check JSON body first
    const body = await req.json().catch(() => null);
    if (body && typeof body.refreshToken === "string") {
      refreshToken = body.refreshToken;
    }

    // Fall back to HttpOnly cookie
    if (!refreshToken) {
      refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE_NAME)?.value || null;
    }

    if (!refreshToken) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Refresh token is required",
          },
        },
        { status: 400 }
      );
    }

    // Refresh session via domain service
    const tokens = await refreshSession(refreshToken);

    const response = NextResponse.json(
      {
        success: true,
        data: {
          tokens,
        },
      },
      { status: 200 }
    );

    // Update HttpOnly cookies
    setAuthCookies(response, tokens);

    return response;
  } catch (error: any) {
    console.error("[POST /api/v1/auth/refresh] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: error.message || "Session refresh failed",
        },
      },
      { status: 401 }
    );
  }
}
