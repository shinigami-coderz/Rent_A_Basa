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
import { DbUser, SafeUser, UserSession, UserRole, AuditLogEntry } from "../../types/types.auth";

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
  disclaimerAcceptedAt: Date;
}

/**
 * Strips password_hash from a full DbUser row to produce a SafeUser.
 */
export function toSafeUser(user: DbUser): SafeUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password_hash, ...safeUser } = user;
  return safeUser;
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
      name, email, phone, password_hash, role, wallet_address, disclaimer_accepted_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7
    )
    RETURNING *;
  `;

  const values = [
    params.name,
    params.email.toLowerCase().trim(),
    params.phone.trim(),
    params.passwordHash,
    params.role,
    params.walletAddress.toLowerCase().trim(),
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
    entry.ipAddress || null,
  ]);
}
