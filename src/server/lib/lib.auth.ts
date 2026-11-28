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

import crypto from "crypto";
import { NextRequest } from "next/server";
import { verifyAccessToken } from "./lib.jwt";
import { ACCESS_TOKEN_COOKIE_NAME } from "./lib.cookies";
import { AuthTokenPayload } from "../types/types.auth";
import { findUserById } from "../db/repositories/repositories.user";
import { env } from "../config/config.env";

/**
 * Extracts and cryptographically verifies the authenticated user from request headers or cookies.
 * Enforces Tier-1 email verification and monotonic token_version checks against PostgreSQL.
 *
 * @param req - Incoming NextRequest
 * @returns AuthTokenPayload if authenticated and email-verified, or null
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

  const payload = await verifyAccessToken(token);
  if (!payload || !payload.userId) {
    return null;
  }

  const user = await findUserById(payload.userId);
  if (!user || !user.email_verified) {
    return null;
  }

  const dbTokenVersion = typeof user.token_version === "number" ? user.token_version : 0;
  const jwtTokenVersion = typeof payload.tokenVersion === "number" ? payload.tokenVersion : 0;
  if (jwtTokenVersion !== dbTokenVersion) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email,
    role: user.role,
    walletAddress: user.wallet_address,
    emailVerified: user.email_verified,
    nidVerified: user.nid_verified,
    tokenVersion: dbTokenVersion,
  };
}

/**
 * Verifies system cron/automation bearer tokens in constant time using CRON_SECRET.
 * Never falls back to JWT signing keys.
 */
export function verifyCronBearerSecret(req: NextRequest): boolean {
  const configuredSecret = (process.env.CRON_SECRET || env.CRON_SECRET || "").trim();
  if (configuredSecret.length < 16) {
    return false;
  }

  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return false;
  }

  const providedSecret = authHeader.slice(7).trim();
  const expectedBuf = Buffer.from(configuredSecret, "utf8");
  const providedBuf = Buffer.from(providedSecret, "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}
