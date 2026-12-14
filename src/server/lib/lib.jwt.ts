/**
 * ==============================================================================
 * Rent_A_Basa - JWT Token Signing and Verification
 * File: src/server/lib/lib.jwt.ts
 *
 * Description:
 *   Issues and verifies JSON Web Tokens (JWT) using `jose`.
 *   Supports short-lived Access Tokens (15 min) and long-lived Refresh Tokens (14 days).
 *   Enforces HS256 algorithm with strong pre-shared symmetric secrets.
 * ==============================================================================
 */

import { SignJWT, jwtVerify } from "jose";
import crypto from "crypto";
import { env } from "../config/config.env";
import { AuthTokenPayload } from "../types/types.auth";

/** Secret keys converted to Uint8Array for jose Web Crypto API compatibility */
const accessSecretKey = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
const refreshSecretKey = new TextEncoder().encode(env.JWT_REFRESH_SECRET);

/**
 * Signs a short-lived access token containing user identity and role.
 *
 * @param payload - User identity attributes to embed in the token
 * @returns Promise resolving to signed JWT string
 */
export async function signAccessToken(payload: AuthTokenPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setIssuer("rent-a-basa")
    .setAudience("rent-a-basa-app")
    .setExpirationTime(`${env.JWT_ACCESS_TTL_MINUTES}m`)
    .sign(accessSecretKey);
}

/**
 * Verifies an access token and returns its decoded payload.
 *
 * @param token - Raw JWT string from Authorization header or cookie
 * @returns Decoded AuthTokenPayload, or null if invalid/expired
 */
export async function verifyAccessToken(token: string): Promise<AuthTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, accessSecretKey, {
      algorithms: ["HS256"],
      issuer: "rent-a-basa",
      audience: "rent-a-basa-app",
    });

    return {
      userId: payload.userId as string,
      email: payload.email as string,
      role: payload.role as AuthTokenPayload["role"],
      walletAddress: payload.walletAddress as string,
      emailVerified:
        typeof payload.emailVerified === "boolean" ? payload.emailVerified : undefined,
      nidVerified:
        typeof payload.nidVerified === "boolean" ? payload.nidVerified : undefined,
      tokenVersion:
        typeof payload.tokenVersion === "number" ? payload.tokenVersion : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Generates an opaque, cryptographically random refresh token string and its SHA-256 hash.
 * The raw token is sent to the client; the SHA-256 hash is persisted in the database.
 *
 * @returns Object containing rawToken (to send to client) and tokenHash (to store in DB)
 */
export function generateRefreshToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(40).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  return { rawToken, tokenHash };
}

/**
 * Hashes a client-supplied refresh token for database lookup.
 *
 * @param rawToken - Raw refresh token from client
 * @returns Hex-encoded SHA-256 digest
 */
export function hashRefreshToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}
