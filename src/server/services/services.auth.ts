/**
 * ==============================================================================
 * Rent_A_Basa - Authentication Business Logic Service
 * File: src/server/services/services.auth.ts
 *
 * Description:
 *   Handles core identity operations:
 *     - User registration with duplicate checks and initial EVM wallet assignment
 *     - Credential verification and audit logging
 *     - Access token issuance and refresh token session persistence
 *     - Refresh token rotation and session revocation
 * ==============================================================================
 */

import crypto from "crypto";
import {
  createUser,
  findUserByEmail,
  findUserByPhone,
  createSession,
  findActiveSession,
  deleteSession,
  recordAuditLog,
  toSafeUser,
} from "../db/repositories/repositories.user";
import { hashPassword, verifyPassword } from "../lib/lib.password";
import {
  signAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} from "../lib/lib.jwt";
import { env } from "../config/config.env";
import { SafeUser } from "../types/types.auth";
import { SignupInput, LoginInput } from "../validators/validators.auth";

/**
 * Standard authentication result containing tokens and safe user profile.
 */
export interface AuthResult {
  user: SafeUser;
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

/**
 * Generates a deterministic mock EVM wallet address from user email for initial testing.
 * In production/Phase BC, this will integrate with KMS / Web3 key generation.
 */
function generateInitialWalletAddress(email: string): string {
  const hash = crypto.createHash("sha256").update(email.toLowerCase()).digest("hex");
  return `0x${hash.slice(0, 40)}`;
}

/**
 * Registers a new user account, creates an initial session, and logs the audit event.
 *
 * @param input - Validated registration parameters
 * @param metadata - Request contextual metadata (IP, user agent)
 * @returns AuthResult with tokens and safe user object
 * @throws Error if email or phone number is already registered
 */
export async function registerUser(
  input: SignupInput,
  metadata: { ipAddress?: string | null; userAgent?: string | null } = {}
): Promise<AuthResult> {
  // 1. Check for existing email conflict
  const existingEmail = await findUserByEmail(input.email);
  if (existingEmail) {
    throw new Error("An account with this email address already exists");
  }

  // 2. Check for existing phone conflict
  const existingPhone = await findUserByPhone(input.phone);
  if (existingPhone) {
    throw new Error("An account with this phone number already exists");
  }

  // 3. Hash password using bcrypt (12 rounds)
  const passwordHash = await hashPassword(input.password);

  // 4. Generate wallet address
  const walletAddress = generateInitialWalletAddress(input.email);

  // 5. Persist user record in PostgreSQL
  const newUser = await createUser({
    name: input.name,
    email: input.email,
    phone: input.phone,
    passwordHash,
    role: input.role,
    walletAddress,
    disclaimerAcceptedAt: new Date(),
  });

  // 6. Issue access and refresh tokens
  const accessToken = await signAccessToken({
    userId: newUser.id,
    email: newUser.email,
    role: newUser.role,
    walletAddress: newUser.wallet_address,
  });

  const { rawToken, tokenHash } = generateRefreshToken();
  const refreshExpiresAt = new Date(
    Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  // 7. Store active session in database
  await createSession(
    newUser.id,
    tokenHash,
    refreshExpiresAt,
    metadata.userAgent || null,
    metadata.ipAddress || null
  );

  // 8. Record audit log entry
  await recordAuditLog({
    userId: newUser.id,
    action: "USER_REGISTERED",
    entityType: "user",
    entityId: newUser.id,
    payload: { role: newUser.role, walletAddress: newUser.wallet_address },
    ipAddress: metadata.ipAddress || null,
  });

  return {
    user: toSafeUser(newUser),
    accessToken,
    refreshToken: rawToken,
    expiresInSeconds: env.JWT_ACCESS_TTL_MINUTES * 60,
  };
}

/**
 * Authenticates user credentials, issues new tokens, and creates a session.
 *
 * @param input - Login credentials (email, password)
 * @param metadata - Request contextual metadata (IP, user agent)
 * @returns AuthResult with tokens and safe user object
 * @throws Error if credentials are invalid
 */
export async function authenticateUser(
  input: LoginInput,
  metadata: { ipAddress?: string | null; userAgent?: string | null } = {}
): Promise<AuthResult> {
  // 1. Find user by email
  const user = await findUserByEmail(input.email);
  if (!user) {
    // Avoid user enumeration: generic error message
    throw new Error("Invalid email or password");
  }

  // 2. Verify candidate password against stored bcrypt hash
  const isMatch = await verifyPassword(input.password, user.password_hash);
  if (!isMatch) {
    await recordAuditLog({
      userId: user.id,
      action: "LOGIN_FAILED",
      entityType: "user",
      entityId: user.id,
      payload: { reason: "password_mismatch" },
      ipAddress: metadata.ipAddress || null,
    });
    throw new Error("Invalid email or password");
  }

  // 3. Issue new access token
  const accessToken = await signAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    walletAddress: user.wallet_address,
  });

  // 4. Generate and persist new refresh token session
  const { rawToken, tokenHash } = generateRefreshToken();
  const refreshExpiresAt = new Date(
    Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  await createSession(
    user.id,
    tokenHash,
    refreshExpiresAt,
    metadata.userAgent || null,
    metadata.ipAddress || null
  );

  // 5. Record successful login audit log
  await recordAuditLog({
    userId: user.id,
    action: "LOGIN_SUCCESS",
    entityType: "user",
    entityId: user.id,
    ipAddress: metadata.ipAddress || null,
  });

  return {
    user: toSafeUser(user),
    accessToken,
    refreshToken: rawToken,
    expiresInSeconds: env.JWT_ACCESS_TTL_MINUTES * 60,
  };
}

/**
 * Rotates an active refresh token, issuing a new access token and rotating the session token.
 *
 * @param rawRefreshToken - Client-provided refresh token
 * @returns New tokens and user safe profile
 * @throws Error if session is invalid or expired
 */
export async function refreshSession(
  rawRefreshToken: string,
  metadata: { ipAddress?: string | null; userAgent?: string | null } = {}
): Promise<AuthResult> {
  const tokenHash = hashRefreshToken(rawRefreshToken);

  // 1. Look up active session
  const session = await findActiveSession(tokenHash);
  if (!session) {
    throw new Error("Invalid or expired session. Please sign in again.");
  }

  // 2. Invalidate the consumed refresh token (token rotation prevents reuse)
  await deleteSession(tokenHash);

  // 3. Look up user details
  const user = await import("../db/repositories/repositories.user").then((repo) =>
    repo.findUserById(session.user_id)
  );

  if (!user) {
    throw new Error("User account associated with this session no longer exists.");
  }

  // 4. Issue fresh tokens
  const accessToken = await signAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    walletAddress: user.wallet_address,
  });

  const { rawToken: newRawToken, tokenHash: newTokenHash } = generateRefreshToken();
  const refreshExpiresAt = new Date(
    Date.now() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  await createSession(
    user.id,
    newTokenHash,
    refreshExpiresAt,
    metadata.userAgent || null,
    metadata.ipAddress || null
  );

  return {
    user: toSafeUser(user),
    accessToken,
    refreshToken: newRawToken,
    expiresInSeconds: env.JWT_ACCESS_TTL_MINUTES * 60,
  };
}

/**
 * Revokes a session upon explicit user logout.
 *
 * @param rawRefreshToken - Refresh token to invalidate
 */
export async function logoutUser(rawRefreshToken: string): Promise<void> {
  const tokenHash = hashRefreshToken(rawRefreshToken);
  await deleteSession(tokenHash);
}
