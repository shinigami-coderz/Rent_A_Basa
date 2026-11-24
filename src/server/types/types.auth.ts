/**
 * ==============================================================================
 * Rent_A_Basa - Core Authentication & Identity Domain Types
 * File: src/server/types/types.auth.ts
 *
 * Description:
 *   Shared TypeScript interfaces for users, sessions, roles, JWT claims,
 *   and audit logging across the server layer.
 * ==============================================================================
 */

/**
 * Permitted user authorization roles in Rent_A_Basa:
 * - 'tenant': Standard renter applying for homes and signing agreements
 * - 'landlord': Property owner managing listings and drafting agreements
 * - 'admin': Platform governance, review revocation, and system oversight
 */
export type UserRole = "tenant" | "landlord" | "admin";

/**
 * Represents the complete user record as persisted in the PostgreSQL `users` table.
 * Includes security-sensitive fields like password_hash.
 */
export interface DbUser {
  /** Unique primary key identifier (UUID v4) */
  id: string;

  /** Full human name of the user */
  name: string;

  /** Verified unique email address */
  email: string;

  /** Contact phone number (in +880 format for Bangladesh) */
  phone: string;

  /** Cryptographically hashed password using bcrypt (cost factor >= 12) */
  password_hash: string;

  /** Assigned user access role */
  role: UserRole;

  /** Pseudonymous EVM public wallet address for cryptographic signatures */
  wallet_address: string;

  /** Flag indicating whether identity or property ownership was verified */
  is_verified: boolean;

  /** Timestamp when user accepted the mandatory legal onboarding disclaimer */
  disclaimer_accepted_at: Date;

  /** Account creation timestamp (UTC) */
  created_at: Date;

  /** Last account modification timestamp (UTC) */
  updated_at: Date;
}

/**
 * Safe user profile returned to client-side consumers and API responses.
 * Strictly omits the password_hash and internal security fields.
 */
export type SafeUser = Omit<DbUser, "password_hash">;

/**
 * Represents an active user session in the PostgreSQL `user_sessions` table.
 * Supports refresh token rotation and multi-device sign-in management.
 */
export interface UserSession {
  /** Unique session identifier (UUID v4) */
  id: string;

  /** Foreign key pointing to the authenticated user */
  user_id: string;

  /** SHA-256 hash of the issued refresh token (never store raw tokens) */
  refresh_token_hash: string;

  /** Client User-Agent string for device identification and audit */
  user_agent: string | null;

  /** Client IP address for geographical fraud and anomaly detection */
  ip_address: string | null;

  /** Session expiration timestamp after which refresh token is invalid */
  expires_at: Date;

  /** Session creation timestamp */
  created_at: Date;
}

/**
 * Payload encoded inside the cryptographically signed JWT access token.
 * Attached to incoming HTTP requests via Authorization header or secure cookie.
 */
export interface AuthTokenPayload {
  /** Subject identifier matching the user's primary key ID */
  userId: string;

  /** User email address */
  email: string;

  /** Role for fast RBAC authorization checks without immediate DB lookups */
  role: UserRole;

  /** User's public wallet address for signature cross-referencing */
  walletAddress: string;
}

/**
 * Structure representing an entry to be committed to the append-only `audit_logs` table.
 * Required for financial, agreement, and administrative mutation tracking.
 */
export interface AuditLogEntry {
  /** ID of the user performing the action (null for public or system jobs) */
  userId?: string | null;

  /** Unique uppercase action code (e.g. 'AGREEMENT_SIGNED', 'PAYMENT_RECORDED') */
  action: string;

  /** Target domain entity name (e.g. 'agreement', 'payment', 'listing') */
  entityType: string;

  /** Target entity UUID identifier */
  entityId?: string | null;

  /** Structured JSON metadata containing non-sensitive change details */
  payload?: Record<string, unknown> | null;

  /** Client IP address triggering the mutation */
  ipAddress?: string | null;
}
