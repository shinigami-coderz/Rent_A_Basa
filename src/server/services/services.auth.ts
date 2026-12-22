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
import { ethers } from "ethers";
import {
  createUser,
  findUserByEmail,
  findUserByPhone,
  findUserById,
  createSession,
  findActiveSession,
  deleteSession,
  recordAuditLog,
  toSafeUser,
  setEmailVerificationToken,
  findUserByVerificationToken,
  markEmailAsVerified,
  setPasswordResetToken,
  findUserByPasswordResetToken,
  updatePasswordAndClearResetToken,
  deleteAllUserSessions,
  deleteExpiredUnverifiedUsers,
  updateUserNidStatus,
  createVerificationRequest,
  findVerificationRequestById,
  findLatestVerificationRequestByUserId,
  findVerificationRequests,
  updateVerificationRequest,
} from "../db/repositories/repositories.user";
import { hashPassword, verifyPassword } from "../lib/lib.password";
import {
  signAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} from "../lib/lib.jwt";
import { encryptField, decryptField, maskNidNumber } from "../lib/lib.encryption";
import { sendVerificationEmail, sendPasswordResetEmail } from "../lib/lib.email";
import { env } from "../config/config.env";
import {
  SafeUser,
  NidVerificationStatus,
  SafeVerificationRequest,
} from "../types/types.auth";
import {
  SignupInput,
  LoginInput,
  VerifyNidInput,
  ReviewVerificationInput,
} from "../validators/validators.auth";

/**
 * Registration outcome before Tier-1 email verification completes.
 */
export interface SignupResult {
  user: SafeUser;
  emailVerificationPending: true;
}

/**
 * Standard authentication result containing tokens and safe user profile.
 */
export interface AuthResult {
  user: SafeUser;
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

function hashOneTimeSecret(secret: string): string {
  return crypto.createHash("sha256").update(secret.trim()).digest("hex");
}

/**
 * Generates a deterministic mock EVM wallet address from user email for legacy test checks.
 */
function generateInitialWalletAddress(email: string): string {
  const hash = crypto.createHash("sha256").update(email.toLowerCase()).digest("hex");
  return `0x${hash.slice(0, 40)}`;
}

/**
 * Generates a cryptographically random EVM wallet address when the client does not supply one.
 */
function generateRandomWalletAddress(): string {
  return ethers.Wallet.createRandom().address.toLowerCase();
}

/**
 * Checks whether a user's wallet_address is still the synthetic signup placeholder
 * rather than a user-controlled external wallet.
 */
export function isPlaceholderWalletAddress(email: string, walletAddress: string): boolean {
  return walletAddress.trim().toLowerCase() === generateInitialWalletAddress(email).toLowerCase();
}

/**
 * Registers a new user account, stores hashed single-use verification tokens,
 * dispatches the verification email, and logs the audit event.
 * Active session tokens are only issued after email verification and login.
 */
export async function registerUser(
  input: SignupInput,
  metadata: { ipAddress?: string | null; userAgent?: string | null } = {}
): Promise<SignupResult> {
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

  // 4. Always generate a unique profile default EVM wallet + encrypted signing key
  const generatedWallet = ethers.Wallet.createRandom();
  const defaultWalletAddress = generatedWallet.address.toLowerCase();
  const defaultWalletPrivateKeyEncrypted = encryptField(generatedWallet.privateKey);
  const suppliedWallet = input.walletAddress?.trim().toLowerCase();
  const walletAddress = suppliedWallet || defaultWalletAddress;
  const walletSource: "profile_default" | "metamask" = suppliedWallet
    ? "metamask"
    : "profile_default";

  // 5. Persist user record in PostgreSQL
  const newUser = await createUser({
    name: input.name,
    email: input.email,
    phone: input.phone,
    passwordHash,
    role: input.role,
    walletAddress,
    defaultWalletAddress,
    defaultWalletPrivateKeyEncrypted,
    walletSource,
    disclaimerAcceptedAt: new Date(),
  });

  // 6. Generate single-use 6-digit verification code and 1-click link token (15-minute expiration)
  const verificationCode = crypto.randomInt(100000, 1000000).toString();
  const linkToken = crypto.randomBytes(32).toString("hex");
  const combinedTokenHash = `${hashOneTimeSecret(verificationCode)}:${hashOneTimeSecret(linkToken)}`;
  const verificationExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await setEmailVerificationToken(newUser.id, combinedTokenHash, verificationExpiresAt);

  // Dispatch transactional email with 6-digit code and 1-click link
  await sendVerificationEmail(newUser.email, newUser.name, verificationCode, linkToken);

  // 7. Record audit log entry (session tokens are issued only after email verification + login)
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
    emailVerificationPending: true,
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

  // 3. Enforce mandatory Email Verification access gate
  if (!user.email_verified) {
    await recordAuditLog({
      userId: user.id,
      action: "LOGIN_BLOCKED_UNVERIFIED_EMAIL",
      entityType: "user",
      entityId: user.id,
      ipAddress: metadata.ipAddress || null,
    });
    throw new Error("Please verify your email before using the application. Check your inbox for the verification link.");
  }

  // 4. Issue new access token
  const accessToken = await signAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    walletAddress: user.wallet_address,
    emailVerified: user.email_verified,
    nidVerified: user.nid_verified,
    tokenVersion: user.token_version ?? 0,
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

  if (!user || !user.email_verified) {
    throw new Error("User account associated with this session is missing or email is not verified.");
  }

  // 4. Issue fresh tokens
  const accessToken = await signAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    walletAddress: user.wallet_address,
    emailVerified: user.email_verified,
    nidVerified: user.nid_verified,
    tokenVersion: user.token_version ?? 0,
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

/**
 * Confirms a user's email address using a valid verification token or 6-digit code.
 *
 * @param tokenOrCode - Single-use hex token or 6-digit code
 * @param email - Optional user email for disambiguation
 * @returns SafeUser with email_verified set to true
 */
export async function verifyEmail(
  tokenOrCode: string,
  email?: string
): Promise<{ success: boolean; message: string; user: SafeUser }> {
  const secretHash = hashOneTimeSecret(tokenOrCode);
  const user = await findUserByVerificationToken(secretHash, email);
  if (!user) {
    throw new Error("Invalid or expired verification code or link. Please request a new verification code.");
  }

  const updatedUser = await markEmailAsVerified(user.id);

  await recordAuditLog({
    userId: user.id,
    action: "USER_EMAIL_VERIFIED",
    entityType: "user",
    entityId: user.id,
    payload: { email: user.email },
  });

  return {
    success: true,
    message: "Email address verified successfully. You may now access the platform.",
    user: toSafeUser(updatedUser),
  };
}

/**
 * Regenerates and re-dispatches a 6-digit verification code and 1-click link to user's email.
 *
 * @param email - Target user email address
 */
export async function resendEmailVerification(
  email: string
): Promise<{ success: boolean; message: string }> {
  const user = await findUserByEmail(email);
  if (!user) {
    // Avoid user enumeration
    return {
      success: true,
      message: "If an account exists with this email address, a verification link has been sent.",
    };
  }

  if (user.email_verified) {
    throw new Error("This email address is already verified.");
  }

  const verificationCode = crypto.randomInt(100000, 1000000).toString();
  const linkToken = crypto.randomBytes(32).toString("hex");
  const combinedTokenHash = `${hashOneTimeSecret(verificationCode)}:${hashOneTimeSecret(linkToken)}`;
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await setEmailVerificationToken(user.id, combinedTokenHash, expiresAt);

  // Send real email via SMTP
  await sendVerificationEmail(user.email, user.name, verificationCode, linkToken);

  await recordAuditLog({
    userId: user.id,
    action: "EMAIL_VERIFICATION_RESENT",
    entityType: "user",
    entityId: user.id,
    payload: { email: user.email },
  });

  return {
    success: true,
    message: "A new 6-digit verification code and verification link have been sent to your email inbox.",
  };
}

/**
 * Initiates the forgot-password workflow:
 *   1. Looks up the account by email; returns not-found if no user exists in the system (never sends mail).
 *   2. Generates a CSPRNG 6-digit code + 32-byte link token.
 *   3. Persists SHA-256 hashes (`codeHash:tokenHash`) with TTL expiry.
 *   4. Sends an email containing both the 6-digit code and 1-click reset link.
 */
export async function requestPasswordReset(
  email: string,
  metadata: { ipAddress?: string | null } = {}
): Promise<{ success: boolean; message: string; notFound?: boolean }> {
  const user = await findUserByEmail(email);
  if (!user) {
    return {
      success: false,
      notFound: true,
      message: "No account found with this email address.",
    };
  }

  const resetCode = crypto.randomInt(100000, 1000000).toString();
  const linkToken = crypto.randomBytes(32).toString("hex");
  const combinedHash = `${hashOneTimeSecret(resetCode)}:${hashOneTimeSecret(linkToken)}`;
  const expiresAt = new Date(Date.now() + env.PASSWORD_RESET_TTL_MINUTES * 60 * 1000);

  await setPasswordResetToken(user.id, combinedHash, expiresAt);
  await sendPasswordResetEmail(user.email, user.name, resetCode, linkToken);

  await recordAuditLog({
    userId: user.id,
    action: "PASSWORD_RESET_REQUESTED",
    entityType: "user",
    entityId: user.id,
    ipAddress: metadata.ipAddress || null,
  });

  return {
    success: true,
    message: "Password reset code and instructions have been sent to your email address.",
  };
}

/**
 * Validates whether a password reset token or code is currently valid and unexpired.
 */
export async function validatePasswordResetToken(
  tokenOrCode: string,
  email?: string
): Promise<boolean> {
  const secretHash = hashOneTimeSecret(tokenOrCode);
  const user = await findUserByPasswordResetToken(secretHash, email);
  return Boolean(user);
}

/**
 * Completes a password reset using a valid 6-digit code or 1-click link token:
 *   - Verifies unexpired SHA-256 token/code hash
 *   - Hashes new password with bcrypt
 *   - Clears reset token (single-use)
 *   - Revokes all existing refresh token sessions for security
 */
export async function resetPassword(
  tokenOrCode: string,
  newPassword: string,
  email?: string,
  metadata: { ipAddress?: string | null } = {}
): Promise<{ success: boolean; message: string }> {
  const secretHash = hashOneTimeSecret(tokenOrCode);
  const user = await findUserByPasswordResetToken(secretHash, email);

  if (!user) {
    throw new Error(
      "Invalid or expired password reset code or link. Please request a new password reset."
    );
  }

  const newPasswordHash = await hashPassword(newPassword);
  await updatePasswordAndClearResetToken(user.id, newPasswordHash);
  await deleteAllUserSessions(user.id);

  await recordAuditLog({
    userId: user.id,
    action: "PASSWORD_RESET_COMPLETED",
    entityType: "user",
    entityId: user.id,
    ipAddress: metadata.ipAddress || null,
  });

  return {
    success: true,
    message: "Password has been reset successfully. You may now log in with your new password.",
  };
}

/**
 * Purges unverified email accounts older than the configured retention period.
 * Intended to be executed daily via scheduler or `/api/v1/jobs/cleanup-unverified`.
 */
export async function purgeUnverifiedAccounts(
  retentionHours: number = env.UNVERIFIED_ACCOUNT_RETENTION_HOURS
): Promise<{ deletedCount: number; retentionHours: number }> {
  const { deletedCount, deletedIds } = await deleteExpiredUnverifiedUsers(retentionHours);

  await recordAuditLog({
    action: "UNVERIFIED_ACCOUNTS_PURGED",
    entityType: "user",
    payload: {
      deletedCount,
      retentionHours,
      deletedUserIdsCount: deletedIds.length,
    },
  });

  return { deletedCount, retentionHours };
}

/**
 * Submits National Identity (NID) document proofs for administrative review.
 * Enforces Hard Rule 2 (No PII on-chain, encrypted at rest off-chain).
 *
 * @param userId - Requesting user UUID
 * @param input - Validated NID verification parameters
 */
export async function submitNidVerification(
  userId: string,
  input: VerifyNidInput
): Promise<{ success: boolean; message: string; requestId: string; status: NidVerificationStatus }> {
  const user = await findUserById(userId);
  if (!user) {
    throw new Error("User account not found");
  }

  if (user.nid_verified) {
    throw new Error("Your National ID has already been verified.");
  }

  if (user.nid_verification_status === "pending") {
    throw new Error("You already have an NID verification submission pending administrative review.");
  }

  // Encrypt NID number at rest with AES-256-GCM
  const nidNumberEncrypted = encryptField(input.nidNumber);

  const request = await createVerificationRequest({
    userId,
    verificationType: "nid",
    nidNumberEncrypted,
    nidFrontPhotoUrl: input.nidFrontPhotoUrl,
    nidBackPhotoUrl: input.nidBackPhotoUrl,
    fullName: input.fullName,
    dateOfBirth: input.dateOfBirth,
  });

  await updateUserNidStatus(userId, "pending", {
    frontUrl: input.nidFrontPhotoUrl,
    backUrl: input.nidBackPhotoUrl,
    rejectionReason: null,
  });

  await recordAuditLog({
    userId,
    action: "NID_VERIFICATION_SUBMITTED",
    entityType: "verification_request",
    entityId: request.id,
    payload: {
      maskedNid: maskNidNumber(input.nidNumber),
      fullName: input.fullName,
    },
  });

  return {
    success: true,
    message: "Your National ID documents have been submitted and are pending administrative review.",
    requestId: request.id,
    status: "pending",
  };
}

/**
 * Retrieves the comprehensive verification status for a user.
 *
 * @param userId - Target user UUID
 */
export async function getVerificationStatus(userId: string): Promise<{
  emailVerified: boolean;
  emailVerifiedAt: Date | null;
  nidVerified: boolean;
  nidVerifiedAt: Date | null;
  nidVerificationStatus: NidVerificationStatus;
  nidRejectionReason: string | null;
  latestRequest: SafeVerificationRequest | null;
}> {
  const user = await findUserById(userId);
  if (!user) {
    throw new Error("User account not found");
  }

  const latestReq = await findLatestVerificationRequestByUserId(userId);
  let safeRequest: SafeVerificationRequest | null = null;

  if (latestReq) {
    let maskedNid: string | null = null;
    if (latestReq.nid_number_encrypted) {
      try {
        const decrypted = decryptField(latestReq.nid_number_encrypted);
        maskedNid = maskNidNumber(decrypted);
      } catch {
        maskedNid = "************";
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { nid_number_encrypted, ...rest } = latestReq;
    safeRequest = {
      ...rest,
      nid_number_masked: maskedNid,
      user_email: user.email,
      user_name: user.name,
      user_role: user.role,
    };
  }

  return {
    emailVerified: user.email_verified,
    emailVerifiedAt: user.email_verified_at,
    nidVerified: user.nid_verified,
    nidVerifiedAt: user.nid_verified_at,
    nidVerificationStatus: user.nid_verification_status,
    nidRejectionReason: user.nid_rejection_reason,
    latestRequest: safeRequest,
  };
}

/**
 * Lists verification requests for administrative review.
 */
export async function listVerificationRequests(
  status?: string,
  limit: number = 20,
  offset: number = 0
): Promise<{ requests: SafeVerificationRequest[]; total: number }> {
  return findVerificationRequests(status, limit, offset);
}

/**
 * Processes an administrator decision on a submitted verification request.
 *
 * @param adminUserId - Authenticated admin user UUID
 * @param requestId - Target verification request UUID
 * @param input - Review decision ('approve' or 'reject' with optional reason/notes)
 */
export async function reviewNidVerification(
  adminUserId: string,
  requestId: string,
  input: ReviewVerificationInput
): Promise<{ success: boolean; message: string; request: SafeVerificationRequest }> {
  const admin = await findUserById(adminUserId);
  if (!admin || admin.role !== "admin") {
    throw new Error("Unauthorized: Only platform administrators can review verification submissions.");
  }

  const existingRequest = await findVerificationRequestById(requestId);
  if (!existingRequest) {
    throw new Error("Verification request not found");
  }

  if (existingRequest.status !== "pending") {
    throw new Error(`This verification request has already been reviewed (current status: ${existingRequest.status}).`);
  }

  const isApproved = input.action === "approve";
  const newStatus = isApproved ? "verified" : "rejected";

  const updatedDbRequest = await updateVerificationRequest(requestId, {
    status: newStatus,
    reviewedBy: adminUserId,
    adminNotes: input.adminNotes || null,
    reviewedAt: new Date(),
  });

  if (!updatedDbRequest) {
    throw new Error("Failed to update verification request record.");
  }

  if (isApproved) {
    await updateUserNidStatus(existingRequest.user_id, "verified", {
      nidVerified: true,
      nidVerifiedAt: new Date(),
      rejectionReason: null,
    });
  } else {
    await updateUserNidStatus(existingRequest.user_id, "rejected", {
      nidVerified: false,
      rejectionReason: input.rejectionReason || "Verification rejected by administrator.",
    });
  }

  await recordAuditLog({
    userId: adminUserId,
    action: isApproved ? "NID_VERIFICATION_APPROVED" : "NID_VERIFICATION_REJECTED",
    entityType: "verification_request",
    entityId: requestId,
    payload: {
      targetUserId: existingRequest.user_id,
      action: input.action,
      adminNotes: input.adminNotes || null,
      rejectionReason: input.rejectionReason || null,
    },
  });

  let maskedNid: string | null = null;
  if (updatedDbRequest.nid_number_encrypted) {
    try {
      const decrypted = decryptField(updatedDbRequest.nid_number_encrypted);
      maskedNid = maskNidNumber(decrypted);
    } catch {
      maskedNid = "************";
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { nid_number_encrypted, ...rest } = updatedDbRequest;
  const safeReq: SafeVerificationRequest = {
    ...rest,
    nid_number_masked: maskedNid,
  };

  return {
    success: true,
    message: isApproved
      ? "Verification request approved successfully. User NID verified."
      : "Verification request rejected.",
    request: safeReq,
  };
}
