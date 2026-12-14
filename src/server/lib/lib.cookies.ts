/**
 * Rent_A_Basa - Authentication Cookie Helpers
 * 
 * Provides utility functions to set and clear secure HTTP-only cookies
 * for JWT access tokens and long-lived refresh tokens across Next.js route handlers.
 * 
 * Adheres to:
 * - docs/11-SECURITY-PRIVACY-COMPLIANCE.md §2 (Cookie security, SameSite=Strict, HttpOnly)
 * - docs/backend/02-NEXTJS-DESIGN.md & D28 (HttpOnly, SameSite=Strict, Secure cookies)
 * - foldername.filename.extension naming standard: lib.cookies.ts
 */

import { NextResponse } from "next/server";
import { env } from "../config/config.env";

/** Cookie name for the short-lived JWT access token (15 mins) */
export const ACCESS_TOKEN_COOKIE_NAME = "rent_a_basa_access_token";

/** Cookie name for the long-lived refresh token (14 days) */
export const REFRESH_TOKEN_COOKIE_NAME = "rent_a_basa_refresh_token";

/**
 * Attaches authentication cookies (access token + refresh token) to a NextResponse.
 *
 * @param response - The outgoing Next.js NextResponse
 * @param tokens - Object containing accessToken and refreshToken strings
 */
export function setAuthCookies(
  response: NextResponse,
  tokens: { accessToken: string; refreshToken: string }
): void {
  const isProduction = env.NODE_ENV === "production";

  // 15 minutes max age for access token in seconds
  const ACCESS_TOKEN_MAX_AGE_SEC = 15 * 60;
  // 14 days max age for refresh token in seconds
  const REFRESH_TOKEN_MAX_AGE_SEC = 14 * 24 * 60 * 60;

  const cookieEntries = [
    { name: ACCESS_TOKEN_COOKIE_NAME, value: tokens.accessToken, maxAge: ACCESS_TOKEN_MAX_AGE_SEC },
    { name: REFRESH_TOKEN_COOKIE_NAME, value: tokens.refreshToken, maxAge: REFRESH_TOKEN_MAX_AGE_SEC },
  ];

  for (const entry of cookieEntries) {
    response.cookies.set({
      name: entry.name,
      value: entry.value,
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
      path: "/",
      maxAge: entry.maxAge,
    });
  }
}

/**
 * Clears both access token and refresh token cookies from a NextResponse
 * with explicit immediate expiration (`Max-Age=0` and epoch `Expires`).
 * Used upon user logout or session revocation.
 *
 * @param response - The outgoing Next.js NextResponse
 */
export function clearAuthCookies(response: NextResponse): void {
  const isProduction = env.NODE_ENV === "production";
  const expiredAt = new Date(0);

  for (const name of [ACCESS_TOKEN_COOKIE_NAME, REFRESH_TOKEN_COOKIE_NAME]) {
    response.cookies.set({
      name,
      value: "",
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
      path: "/",
      maxAge: 0,
      expires: expiredAt,
    });
  }
}
