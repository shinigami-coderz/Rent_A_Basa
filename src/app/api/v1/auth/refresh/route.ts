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
import { checkRateLimit, extractClientIp } from "@/server/lib/lib.rate-limiter";
import {
  apiBadRequest,
  apiUnauthorized,
  apiInternalError,
} from "@/server/lib/lib.response";

export async function POST(req: NextRequest) {
  try {
    const rateLimitResponse = checkRateLimit(req, {
      maxRequests: 20,
      windowSeconds: 60,
      keyPrefix: "auth-refresh",
    });
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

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
      return apiBadRequest("Refresh token is required in request body or cookie");
    }

    // Refresh session via domain service
    const tokens = await refreshSession(refreshToken, {
      ipAddress: extractClientIp(req),
      userAgent: req.headers.get("user-agent") || "unknown",
    });

    const response = NextResponse.json(
      {
        success: true,
        message: "Session token refreshed successfully",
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
    if (
      error.message?.includes("Invalid") ||
      error.message?.includes("expired") ||
      error.message?.includes("revoked")
    ) {
      return apiUnauthorized(`Token refresh rejected: ${error.message}`);
    }

    console.error("[POST /api/v1/auth/refresh] Error:", error);
    return apiInternalError(
      error,
      "Failed to refresh session token"
    );
  }
}
