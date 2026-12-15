/**
 * ==============================================================================
 * Rent_A_Basa - User and Session Database Repository
 * File: src/server/db/repositories/repositories.user.ts
 *
 * Description:
 *   Data access layer for the `users`, `user_sessions`, and `audit_logs` tables.
 *   Uses strictly parameterized queries via `db.client` to prevent SQL injection.
 * ==============================================================================
 */

import { query } from "../db.client";
import {
  DbUser,
  SafeUser,
  UserSession,
  UserRole,
  AuditLogEntry,
  DbVerificationRequest,
  SafeVerificationRequest,
  NidVerificationStatus,
  UserWalletLink,
} from "../../types/types.auth";
import { decryptField, encryptField, maskNidNumber } from "../../lib/lib.encryption";
import { ethers } from "ethers";

/**
 * Parameters required to register a new user account.
 */
export interface CreateUserParams {
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  walletAddress: string;
  defaultWalletAddress?: string;
  defaultWalletPrivateKeyEncrypted?: Buffer | null;
  walletSource?: "profile_default" | "metamask";
  disclaimerAcceptedAt: Date;
}

/**
 * Strips password_hash and internal security/verification/encryption fields from a DbUser row.
 */
export function toSafeUser(user: DbUser): SafeUser {
  const sanitized = { ...(user as unknown as Record<string, unknown>) };
  delete sanitized.password_hash;
  delete sanitized.email_verification_token;
  delete sanitized.email_verification_expires_at;
  delete sanitized.password_reset_token;
  delete sanitized.password_reset_expires_at;
  delete sanitized.nid_number_encrypted;
  delete sanitized.nid_front_photo_url;
  delete sanitized.nid_back_photo_url;
  delete sanitized.token_version;
  delete sanitized.default_wallet_private_key_encrypted;
  return sanitized as unknown as SafeUser;
}

/**
 * Inserts a new user row into the `users` table.
 *
 * @param params - New user registration parameters
 * @returns The newly created DbUser row
 */
export async function createUser(params: CreateUserParams): Promise<DbUser> {
  const sql = `
    INSERT INTO users (
      name, email, phone, password_hash, role, wallet_address,
      default_wallet_address, default_wallet_private_key_encrypted, wallet_source,
      disclaimer_accepted_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6,
      $7, $8, $9,
      $10
    )
    RETURNING *;
  `;

  const normalizedWallet = params.walletAddress.toLowerCase().trim();
  const normalizedDefault = (params.defaultWalletAddress || normalizedWallet)
    .toLowerCase()
    .trim();

  const values = [
    params.name,
    params.email.toLowerCase().trim(),
    params.phone.trim(),
    params.passwordHash,
    params.role,
    normalizedWallet,
    normalizedDefault,
    params.defaultWalletPrivateKeyEncrypted ?? null,
    params.walletSource ?? "profile_default",
    params.disclaimerAcceptedAt,
  ];

  const result = await query<DbUser>(sql, values);
  return result.rows[0];
}

/**
 * Finds a user by their unique email address.
 *
 * @param email - Target email address
 * @returns DbUser row if found, null otherwise
 */
export async function findUserByEmail(email: string): Promise<DbUser | null> {
  const sql = `SELECT * FROM users WHERE email = $1 LIMIT 1;`;
  const result = await query<DbUser>(sql, [email.toLowerCase().trim()]);
  return result.rows[0] || null;
}

/**
 * Finds a user by their unique primary key ID.
 *
 * @param id - UUID of the user
 * @returns DbUser row if found, null otherwise
 */
export async function findUserById(id: string): Promise<DbUser | null> {
  const sql = `SELECT * FROM users WHERE id = $1 LIMIT 1;`;
  const result = await query<DbUser>(sql, [id]);
  return result.rows[0] || null;
}

/**
 * Finds a user by their contact phone number.
 *
 * @param phone - Phone string
 * @returns DbUser row if found, null otherwise
 */
export async function findUserByPhone(phone: string): Promise<DbUser | null> {
  const sql = `SELECT * FROM users WHERE phone = $1 LIMIT 1;`;
  const result = await query<DbUser>(sql, [phone.trim()]);
  return result.rows[0] || null;
}

/**
 * Creates and stores an active refresh token session in `user_sessions`.
 *
 * @param userId - Target user ID
 * @param tokenHash - SHA-256 hash of the issued refresh token
 * @param expiresAt - Expiration date
 * @param userAgent - Client User-Agent string
 * @param ipAddress - Client IP address
 * @returns Newly created UserSession row
 */
export async function createSession(
  userId: string,
  tokenHash: string,
  expiresAt: Date,
  userAgent: string | null = null,
  ipAddress: string | null = null
): Promise<UserSession> {
  const sql = `
    INSERT INTO user_sessions (
      user_id, refresh_token_hash, expires_at, user_agent, ip_address
    ) VALUES (
      $1, $2, $3, $4, $5
    )
    RETURNING *;
  `;

  const result = await query<UserSession>(sql, [
    userId,
    tokenHash,
    expiresAt,
    userAgent,
    ipAddress,
  ]);
  return result.rows[0];
}

/**
 * Finds a valid active session by refresh token hash.
 *
 * @param tokenHash - SHA-256 hash of candidate refresh token
 * @returns Active UserSession row, or null if expired or nonexistent
 */
export async function findActiveSession(tokenHash: string): Promise<UserSession | null> {
  const sql = `
    SELECT * FROM user_sessions
    WHERE refresh_token_hash = $1 AND expires_at > NOW()
    LIMIT 1;
  `;

  const result = await query<UserSession>(sql, [tokenHash]);
  return result.rows[0] || null;
}

/**
 * Deletes a session by its refresh token hash (used on logout).
 *
 * @param tokenHash - SHA-256 hash of refresh token to invalidate
 */
export async function deleteSession(tokenHash: string): Promise<void> {
  const sql = `DELETE FROM user_sessions WHERE refresh_token_hash = $1;`;
  await query(sql, [tokenHash]);
}

/**
 * Records an immutable audit log entry into `audit_logs`.
 *
 * @param entry - Audit log entry parameters
 */
export async function recordAuditLog(entry: AuditLogEntry): Promise<void> {
  const sql = `
    INSERT INTO audit_logs (
      user_id, action, entity_type, entity_id, payload, ip_address
    ) VALUES (
      $1, $2, $3, $4, $5, $6
    );
  `;

  await query(sql, [
    entry.userId || null,
    entry.action,
    entry.entityType,
    entry.entityId || null,
    entry.payload ? JSON.stringify(entry.payload) : null,
    entry.ipAddress ? entry.ipAddress.slice(0, 45) : null,
  ]);
}

/**
 * Stores a cryptographically generated email verification token for a user.
 */
export async function setEmailVerificationToken(
  userId: string,
  token: string,
  expiresAt: Date
): Promise<void> {
  const sql = `
    UPDATE users
    SET
      email_verification_token = $1,
      email_verification_expires_at = $2,
      updated_at = NOW()
    WHERE id = $3;
  `;
  await query(sql, [token, expiresAt, userId]);
}

/**
 * Finds a user by their unexpired email verification token or 6-digit code.
 */
export async function findUserByVerificationToken(
  tokenOrCodeHash: string,
  email?: string
): Promise<DbUser | null> {
  const sql = `
    SELECT * FROM users
    WHERE (
      email_verification_token = $1
      OR split_part(email_verification_token, ':', 1) = $1
      OR split_part(email_verification_token, ':', 2) = $1
    )
      AND ($2::text IS NULL OR LOWER(email) = LOWER($2))
      AND email_verification_expires_at > NOW()
    LIMIT 1;
  `;
  const result = await query<DbUser>(sql, [tokenOrCodeHash.trim(), email ? email.trim() : null]);
  return result.rows[0] || null;
}

/**
 * Marks a user's email as verified and invalidates the single-use token.
 */
export async function markEmailAsVerified(userId: string): Promise<DbUser> {
  const sql = `
    UPDATE users
    SET
      email_verified = TRUE,
      email_verified_at = NOW(),
      email_verification_token = NULL,
      email_verification_expires_at = NULL,
      updated_at = NOW()
    WHERE id = $1
    RETURNING *;
  `;
  const result = await query<DbUser>(sql, [userId]);
  if (!result.rows[0]) {
    throw new Error(`User with ID ${userId} not found`);
  }
  return result.rows[0];
}

/**
 * Stores a hashed password reset token pair (`codeHash:tokenHash`) for a user.
 */
export async function setPasswordResetToken(
  userId: string,
  tokenHash: string,
  expiresAt: Date
): Promise<void> {
  const sql = `
    UPDATE users
    SET
      password_reset_token = $1,
      password_reset_expires_at = $2,
      updated_at = NOW()
    WHERE id = $3;
  `;
  await query(sql, [tokenHash, expiresAt, userId]);
}

/**
 * Finds a user by their unexpired hashed password reset code or link token.
 */
export async function findUserByPasswordResetToken(
  tokenOrCodeHash: string,
  email?: string
): Promise<DbUser | null> {
  const sql = `
    SELECT * FROM users
    WHERE (
      password_reset_token = $1
      OR split_part(password_reset_token, ':', 1) = $1
      OR split_part(password_reset_token, ':', 2) = $1
    )
      AND ($2::text IS NULL OR LOWER(email) = LOWER($2))
      AND password_reset_expires_at > NOW()
    LIMIT 1;
  `;
  const result = await query<DbUser>(sql, [
    tokenOrCodeHash.trim(),
    email ? email.trim() : null,
  ]);
  return result.rows[0] || null;
}

/**
 * Updates user's password hash and clears the single-use password reset token.
 */
export async function updatePasswordAndClearResetToken(
  userId: string,
  newPasswordHash: string
): Promise<DbUser> {
  const sql = `
    UPDATE users
    SET
      password_hash = $2,
      password_reset_token = NULL,
      password_reset_expires_at = NULL,
      token_version = COALESCE(token_version, 0) + 1,
      updated_at = NOW()
    WHERE id = $1
    RETURNING *;
  `;
  const result = await query<DbUser>(sql, [userId, newPasswordHash]);
  if (!result.rows[0]) {
    throw new Error(`User with ID ${userId} not found`);
  }
  return result.rows[0];
}

/**
 * Deletes all active refresh sessions for a user (used after password reset).
 */
export async function deleteAllUserSessions(userId: string): Promise<void> {
  const sql = `DELETE FROM user_sessions WHERE user_id = $1;`;
  await query(sql, [userId]);
}

/**
 * Deletes unverified email accounts older than the configured retention period.
 * Guards against deleting admins or any user referenced by immutable/restricted records.
 */
export async function deleteExpiredUnverifiedUsers(
  retentionHours: number = 24
): Promise<{ deletedCount: number; deletedIds: string[] }> {
  const sql = `
    DELETE FROM users u
    WHERE u.email_verified = FALSE
      AND u.role <> 'admin'
      AND u.created_at < NOW() - make_interval(hours => $1)
      AND NOT EXISTS (SELECT 1 FROM agreements a WHERE a.landlord_id = u.id OR a.tenant_id = u.id)
      AND NOT EXISTS (SELECT 1 FROM deduction_proposals dp WHERE dp.landlord_id = u.id OR dp.tenant_id = u.id)
      AND NOT EXISTS (SELECT 1 FROM listings l WHERE l.author_id = u.id)
      AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.reviewer_id = u.id OR r.target_id = u.id)
      AND NOT EXISTS (SELECT 1 FROM community_messages cm WHERE cm.user_id = u.id)
      AND NOT EXISTS (SELECT 1 FROM community_notices cn WHERE cn.posted_by = u.id)
      AND NOT EXISTS (SELECT 1 FROM communities c WHERE c.admin_id = u.id)
    RETURNING u.id;
  `;
  const result = await query<{ id: string }>(sql, [retentionHours]);
  const deletedIds = result.rows.map((r) => r.id);
  return {
    deletedCount: deletedIds.length,
    deletedIds,
  };
}

/**
 * Updates a user's NID verification status and associated metadata in the `users` table.
 */
export async function updateUserNidStatus(
  userId: string,
  status: NidVerificationStatus,
  options: {
    nidVerified?: boolean;
    nidVerifiedAt?: Date | null;
    rejectionReason?: string | null;
    frontUrl?: string | null;
    backUrl?: string | null;
  } = {}
): Promise<DbUser> {
  const sql = `
    UPDATE users
    SET
      nid_verification_status = $2,
      nid_verified = COALESCE($3, nid_verified),
      nid_verified_at = COALESCE($4, nid_verified_at),
      nid_rejection_reason = $5,
      nid_front_photo_url = COALESCE($6, nid_front_photo_url),
      nid_back_photo_url = COALESCE($7, nid_back_photo_url),
      updated_at = NOW()
    WHERE id = $1
    RETURNING *;
  `;

  const result = await query<DbUser>(sql, [
    userId,
    status,
    options.nidVerified !== undefined ? options.nidVerified : null,
    options.nidVerifiedAt || null,
    options.rejectionReason || null,
    options.frontUrl || null,
    options.backUrl || null,
  ]);

  if (!result.rows[0]) {
    throw new Error(`User with ID ${userId} not found`);
  }
  return result.rows[0];
}

/**
 * Parameters for creating a document verification submission.
 */
export interface CreateVerificationRequestParams {
  userId: string;
  verificationType?: string;
  nidNumberEncrypted?: Buffer | null;
  nidFrontPhotoUrl: string;
  nidBackPhotoUrl: string;
  fullName?: string | null;
  dateOfBirth?: string | null;
}

/**
 * Creates an entry in the `verification_requests` review queue.
 */
export async function createVerificationRequest(
  params: CreateVerificationRequestParams
): Promise<DbVerificationRequest> {
  const sql = `
    INSERT INTO verification_requests (
      user_id,
      verification_type,
      nid_number_encrypted,
      nid_front_photo_url,
      nid_back_photo_url,
      full_name,
      date_of_birth,
      status
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, 'pending'
    )
    RETURNING *;
  `;

  const result = await query<DbVerificationRequest>(sql, [
    params.userId,
    params.verificationType || "nid",
    params.nidNumberEncrypted || null,
    params.nidFrontPhotoUrl,
    params.nidBackPhotoUrl,
    params.fullName || null,
    params.dateOfBirth || null,
  ]);

  return result.rows[0];
}

/**
 * Finds a verification request by its unique UUID.
 */
export async function findVerificationRequestById(id: string): Promise<DbVerificationRequest | null> {
  const sql = `SELECT * FROM verification_requests WHERE id = $1 LIMIT 1;`;
  const result = await query<DbVerificationRequest>(sql, [id]);
  return result.rows[0] || null;
}

/**
 * Finds the latest verification request submitted by a user.
 */
export async function findLatestVerificationRequestByUserId(
  userId: string
): Promise<DbVerificationRequest | null> {
  const sql = `
    SELECT * FROM verification_requests
    WHERE user_id = $1
    ORDER BY created_at DESC
    LIMIT 1;
  `;
  const result = await query<DbVerificationRequest>(sql, [userId]);
  return result.rows[0] || null;
}

/**
 * Lists verification requests for administrative review.
 */
export async function findVerificationRequests(
  status?: string,
  limit: number = 20,
  offset: number = 0
): Promise<{ requests: SafeVerificationRequest[]; total: number }> {
  let whereClause = "";
  const params: any[] = [];

  if (status && status !== "all") {
    whereClause = "WHERE vr.status = $1";
    params.push(status);
  }

  const countSql = `SELECT COUNT(*) AS total FROM verification_requests vr ${whereClause};`;
  const countResult = await query<{ total: string }>(countSql, params);
  const total = parseInt(countResult.rows[0]?.total || "0", 10);

  const dataParams = [...params, limit, offset];
  const limitParamIdx = params.length + 1;
  const offsetParamIdx = params.length + 2;

  const dataSql = `
    SELECT
      vr.id,
      vr.user_id,
      vr.verification_type,
      vr.nid_number_encrypted,
      vr.nid_front_photo_url,
      vr.nid_back_photo_url,
      vr.full_name,
      vr.date_of_birth,
      vr.status,
      vr.reviewed_by,
      vr.reviewed_at,
      vr.admin_notes,
      vr.created_at,
      vr.updated_at,
      u.email AS user_email,
      u.name AS user_name,
      u.role AS user_role
    FROM verification_requests vr
    JOIN users u ON u.id = vr.user_id
    ${whereClause}
    ORDER BY vr.created_at DESC
    LIMIT $${limitParamIdx} OFFSET $${offsetParamIdx};
  `;

  const result = await query<any>(dataSql, dataParams);

  const requests: SafeVerificationRequest[] = result.rows.map((row) => {
    let maskedNid: string | null = null;
    if (row.nid_number_encrypted) {
      try {
        const decrypted = decryptField(row.nid_number_encrypted);
        maskedNid = maskNidNumber(decrypted);
      } catch {
        maskedNid = "************";
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { nid_number_encrypted, ...safeRow } = row;
    return {
      ...safeRow,
      nid_number_masked: maskedNid,
    };
  });

  return { requests, total };
}

/**
 * Updates a verification request review outcome.
 */
export async function updateVerificationRequest(
  id: string,
  params: {
    status: "verified" | "rejected";
    reviewedBy: string;
    adminNotes?: string | null;
    reviewedAt?: Date;
  }
): Promise<DbVerificationRequest | null> {
  const sql = `
    UPDATE verification_requests
    SET
      status = $2,
      reviewed_by = $3,
      admin_notes = $4,
      reviewed_at = COALESCE($5, NOW()),
      updated_at = NOW()
    WHERE id = $1
    RETURNING *;
  `;

  const result = await query<DbVerificationRequest>(sql, [
    id,
    params.status,
    params.reviewedBy,
    params.adminNotes || null,
    params.reviewedAt || new Date(),
  ]);

  return result.rows[0] || null;
}

/**
 * Updates mutable profile fields (`name`, `phone`, `avatar_url`) for an authenticated user.
 */
export async function updateUserProfile(
  userId: string,
  updates: {
    name?: string;
    phone?: string;
    avatarUrl?: string | null;
    walletAddress?: string;
  }
): Promise<DbUser | null> {
  const fields: string[] = [];
  const values: unknown[] = [userId];
  let idx = 2;

  if (updates.name !== undefined) {
    fields.push(`name = $${idx++}`);
    values.push(updates.name.trim());
  }
  if (updates.phone !== undefined) {
    fields.push(`phone = $${idx++}`);
    values.push(updates.phone.trim());
  }
  if (updates.avatarUrl !== undefined) {
    fields.push(`avatar_url = $${idx++}`);
    values.push(updates.avatarUrl);
  }
  if (updates.walletAddress !== undefined) {
    const normalizedNew = updates.walletAddress.toLowerCase().trim();
    const current = await findUserById(userId);
    if (current) {
      const currentWallet = (current.wallet_address || "").toLowerCase().trim();
      const defaultWallet = (current.default_wallet_address || currentWallet).toLowerCase().trim();
      const isRestoringDefault = Boolean(defaultWallet && normalizedNew === defaultWallet);

      fields.push(`wallet_address = $${idx++}`);
      values.push(normalizedNew);
      fields.push(`wallet_source = $${idx++}`);
      values.push(isRestoringDefault ? "profile_default" : "metamask");

      if (currentWallet && currentWallet !== normalizedNew) {
        await query(
          `
          INSERT INTO user_wallet_links (
            user_id, previous_address, new_address, default_wallet_address, link_type
          ) VALUES ($1, $2, $3, $4, $5);
          `,
          [
            userId,
            currentWallet,
            normalizedNew,
            defaultWallet || currentWallet,
            isRestoringDefault ? "profile_default_restore" : "metamask_switch",
          ]
        );
      }
    } else {
      fields.push(`wallet_address = $${idx++}`);
      values.push(normalizedNew);
    }
  }

  if (fields.length === 0) {
    return findUserById(userId);
  }

  const sql = `
    UPDATE users
    SET ${fields.join(", ")}, updated_at = NOW()
    WHERE id = $1
    RETURNING *;
  `;

  const result = await query<DbUser>(sql, values);
  return result.rows[0] || null;
}

/**
 * Ensures the user has a profile default EVM wallet with an encrypted signing key.
 * Lazily provisions one for legacy accounts created before Migration 018.
 */
export async function ensureDefaultWalletForUser(userId: string): Promise<{
  user: DbUser;
  defaultWalletAddress: string;
  privateKey: string;
}> {
  const user = await findUserById(userId);
  if (!user) {
    throw new Error("User account not found");
  }

  if (user.default_wallet_address && user.default_wallet_private_key_encrypted) {
    return {
      user,
      defaultWalletAddress: user.default_wallet_address.toLowerCase(),
      privateKey: decryptField(user.default_wallet_private_key_encrypted),
    };
  }

  const generated = ethers.Wallet.createRandom();
  const address = generated.address.toLowerCase();
  const encryptedKey = encryptField(generated.privateKey);

  const shouldSetActive =
    !user.wallet_address || user.wallet_source !== "metamask";

  const res = await query<DbUser>(
    `
    UPDATE users
    SET
      default_wallet_address = $2,
      default_wallet_private_key_encrypted = $3,
      wallet_address = CASE WHEN $4 THEN $2 ELSE wallet_address END,
      wallet_source = CASE WHEN $4 THEN 'profile_default' ELSE wallet_source END,
      updated_at = NOW()
    WHERE id = $1
    RETURNING *;
    `,
    [userId, address, encryptedKey, shouldSetActive]
  );

  return {
    user: res.rows[0],
    defaultWalletAddress: address,
    privateKey: generated.privateKey,
  };
}

/**
 * Retrieves the wallet switch/link history for a user (newest first).
 */
export async function findWalletLinksByUserId(
  userId: string
): Promise<UserWalletLink[]> {
  const res = await query<UserWalletLink>(
    `
    SELECT id, user_id, previous_address, new_address, default_wallet_address, link_type, linked_at
    FROM user_wallet_links
    WHERE user_id = $1
    ORDER BY linked_at DESC
    LIMIT 20;
    `,
    [userId]
  );
  return res.rows;
}
