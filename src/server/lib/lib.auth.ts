/**
 * Rent_A_Basa - Authentication Middleware Utility for Route Handlers
 * File: src/server/lib/lib.auth.ts
 *
 * Description:
 *   Extracts and verifies JWT access tokens from Authorization headers or
 *   HttpOnly cookies in Next.js App Router route handlers.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest } from "next/server";
import { verifyAccessToken } from "./lib.jwt";
import { ACCESS_TOKEN_COOKIE_NAME } from "./lib.cookies";
import { AuthTokenPayload } from "../types/types.auth";

/**
 * Extracts and cryptographically verifies the authenticated user from request headers or cookies.
 *
 * @param req - Incoming NextRequest
 * @returns AuthTokenPayload if authenticated, or null
 */
export async function authenticateRequest(
  req: NextRequest
): Promise<AuthTokenPayload | null> {
  let token: string | null = null;

  // Check Bearer authorization header
  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.substring(7);
  }

  // Fall back to HttpOnly cookie
  if (!token) {
    token = req.cookies.get(ACCESS_TOKEN_COOKIE_NAME)?.value || null;
  }

  if (!token) {
    return null;
  }

  return verifyAccessToken(token);
}
