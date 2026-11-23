/**
 * Rent_A_Basa - Authentication Cookie Helpers
 * 
 * Provides utility functions to set and clear secure HTTP-only cookies
 * for JWT access tokens and long-lived refresh tokens across Next.js route handlers.
 * 
 * Adheres to:
 * - docs/11-SECURITY-PRIVACY-COMPLIANCE.md §3 (Cookie security, SameSite=Lax, HttpOnly)
 * - foldername.filename.extension naming standard: lib.cookies.ts
 */

import { NextResponse } from "next/server";
import { env } from "@/server/config/config.env";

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

  // Set access token cookie
  response.cookies.set({
    name: ACCESS_TOKEN_COOKIE_NAME,
    value: tokens.accessToken,
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_TOKEN_MAX_AGE_SEC,
  });

  // Set refresh token cookie
  response.cookies.set({
    name: REFRESH_TOKEN_COOKIE_NAME,
    value: tokens.refreshToken,
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: REFRESH_TOKEN_MAX_AGE_SEC,
  });
}

/**
 * Clears both access token and refresh token cookies from a NextResponse.
 * Used upon user logout or session revocation.
 *
 * @param response - The outgoing Next.js NextResponse
 */
export function clearAuthCookies(response: NextResponse): void {
  response.cookies.delete(ACCESS_TOKEN_COOKIE_NAME);
  response.cookies.delete(REFRESH_TOKEN_COOKIE_NAME);
}
